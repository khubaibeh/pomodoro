import type { Role } from "@pomodoro/core/intent";
import { Context, Effect, Layer, Option, Ref, Scope } from "effect";
import type { BrowserWindow, WebContents } from "electron";
import { type ShellCommand, type Snapshot, channels } from "../../preload/api.ts";
import { loadBounds, rememberBounds } from "./bounds.ts";
import { watchRenderer } from "./watch.ts";
import {
  type RendererLoadError,
  closedWindow,
  loadRenderer,
  makeMainWindow,
  makeMiniWindow,
} from "./windows.ts";

export interface ShellApi {
  readonly main: BrowserWindow;
  readonly roleOf: (sender: WebContents) => Role;
  readonly reveal: Effect.Effect<void>;
  readonly openMini: Effect.Effect<void>;
  readonly closeMini: Effect.Effect<void>;
  readonly windows: Effect.Effect<ReadonlyArray<BrowserWindow>>;
  readonly broadcast: (snapshot: Snapshot, except?: WebContents) => Effect.Effect<void>;
  readonly command: (command: ShellCommand) => Effect.Effect<void>;
  readonly load: Effect.Effect<void, RendererLoadError>;
  readonly closed: Effect.Effect<void>;
}

const make = (devUrl: Option.Option<URL>, boundsPath: string) =>
  Effect.gen(function* () {
    const run = Effect.runForkWith(yield* Effect.context());
    const scope = yield* Scope.Scope;
    const bounds = yield* loadBounds(boundsPath);
    const main = yield* Effect.acquireRelease(
      Effect.sync(() => makeMainWindow(bounds)),
      (window) => Effect.sync(() => window.destroy()),
    );
    yield* rememberBounds(boundsPath, main);
    yield* watchRenderer(main, "main");
    const mini = yield* Ref.make(Option.none<BrowserWindow>());
    yield* Effect.addFinalizer(() =>
      Ref.get(mini).pipe(Effect.map(Option.map((window) => window.destroy()))),
    );

    const windows = Ref.get(mini).pipe(
      Effect.map((open) =>
        [main, ...Option.toArray(open)].filter((window) => !window.isDestroyed()),
      ),
    );

    const reveal = Ref.get(mini).pipe(
      Effect.map((open) => {
        const target = Option.getOrElse(open, () => main);
        if (target.isDestroyed()) return;
        if (target.isMinimized()) target.restore();
        target.show();
        target.focus();
      }),
    );

    const openMini = Effect.gen(function* () {
      if (Option.isSome(yield* Ref.get(mini))) {
        yield* reveal;
        return;
      }
      const window = makeMiniWindow();
      yield* Ref.set(mini, Option.some(window));
      yield* watchRenderer(window, "mini");
      window.once("closed", () => run(Ref.set(mini, Option.none()).pipe(Effect.andThen(reveal))));
      main.hide();
      yield* loadRenderer(window, devUrl, "mini").pipe(
        Effect.catchCause((cause) => Effect.logError("Could not open the mini view", cause)),
        Effect.forkScoped,
      );
    }).pipe(Effect.provideService(Scope.Scope, scope));

    const shell: ShellApi = {
      main,
      roleOf: (sender) => (sender === main.webContents ? "main" : "mini"),
      reveal,
      openMini,
      closeMini: Ref.get(mini).pipe(Effect.map(Option.map((window) => window.close()))),
      windows,
      broadcast: (snapshot, except) =>
        Effect.map(windows, (all) => {
          for (const window of all)
            if (window.webContents !== except) window.webContents.send(channels.changed, snapshot);
        }),
      command: (command) =>
        Effect.sync(() => {
          if (!main.isDestroyed()) main.webContents.send(channels.command, command);
        }),
      load: loadRenderer(main, devUrl, "main"),
      closed: closedWindow(main),
    };
    return shell;
  });

export class Shell extends Context.Service<Shell, ShellApi>()("companion/Shell") {
  static readonly layer = (devUrl: Option.Option<URL>, boundsPath: string) =>
    Layer.effect(Shell, make(devUrl, boundsPath));
}
