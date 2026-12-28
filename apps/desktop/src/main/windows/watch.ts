import { Clock, Effect, Ref, Stream } from "effect";
import { subscribe } from "../system/events.ts";
import type { BrowserWindow } from "electron";
import type { Route } from "./windows.ts";

const hangLimit = "10 seconds";

const crashWindowMs = 60_000;

const crashLimit = 3;

type WindowEvent =
  | { readonly kind: "gone"; readonly reason: string }
  | { readonly kind: "unresponsive" }
  | { readonly kind: "responsive" }
  | { readonly kind: "closed" };

const windowEvents = (window: BrowserWindow) =>
  subscribe<WindowEvent>((emit) => {
    const contents = window.webContents;
    const gone = (_event: Electron.Event, details: Electron.RenderProcessGoneDetails) =>
      emit({ kind: "gone", reason: details.reason });
    const unresponsive = () => emit({ kind: "unresponsive" });
    const responsive = () => emit({ kind: "responsive" });
    const closed = () => emit({ kind: "closed" });
    contents.on("render-process-gone", gone);
    window.on("unresponsive", unresponsive);
    window.on("responsive", responsive);
    window.once("closed", closed);
    return () => {
      if (window.isDestroyed()) return;
      contents.removeListener("render-process-gone", gone);
      window.removeListener("unresponsive", unresponsive);
      window.removeListener("responsive", responsive);
      window.removeListener("closed", closed);
    };
  });

export const watchRenderer = (window: BrowserWindow, route: Route) =>
  Effect.gen(function* () {
    const crashes = yield* Ref.make<ReadonlyArray<number>>([]);
    const hanging = yield* Ref.make(false);

    const restart = (reason: string) =>
      Effect.gen(function* () {
        yield* Ref.set(hanging, false);
        if (window.isDestroyed() || reason === "clean-exit") return;
        const now = yield* Clock.currentTimeMillis;
        const recent = yield* Ref.updateAndGet(crashes, (all) => [
          ...all.filter((at) => now - at < crashWindowMs),
          now,
        ]);
        if (recent.length > crashLimit) {
          yield* Effect.logError("The window keeps failing, so it stays down");
          return;
        }
        yield* Effect.logError("The window stopped, so it reloads").pipe(
          Effect.annotateLogs({ reason }),
        );
        window.webContents.reload();
      });

    const hang = Effect.gen(function* () {
      yield* Ref.set(hanging, true);
      yield* Effect.logWarning("The window stopped responding");
      yield* Effect.sleep(hangLimit);
      if (window.isDestroyed()) return;
      yield* Effect.logError("The window hung too long, so it restarts");
      window.webContents.forcefullyCrashRenderer();
    });

    const recover = Effect.gen(function* () {
      if (yield* Ref.getAndSet(hanging, false)) yield* Effect.logInfo("The window responds again");
    });

    const events = yield* windowEvents(window);
    yield* events.pipe(
      Stream.takeWhile((event) => event.kind !== "closed"),
      Stream.switchMap((event) =>
        Stream.fromEffect(
          event.kind === "gone"
            ? restart(event.reason)
            : event.kind === "unresponsive"
              ? hang
              : recover,
        ),
      ),
      Stream.runDrain,
      Effect.annotateLogs({ window: route }),
      Effect.forkScoped,
    );
  });
