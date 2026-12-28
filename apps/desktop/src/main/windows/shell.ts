import type { Role } from "@pomodoro/core/intent";
import { Context, Data, Effect, Layer, Option, Ref, Scope } from "effect";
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

export type Mini = Data.TaggedEnum<{
  Closed: {};
  Loading: { readonly window: BrowserWindow };
  Open: { readonly window: BrowserWindow };
  Closing: { readonly window: BrowserWindow };
  Failed: { readonly reason: string };
}>;

export const Mini = Data.taggedEnum<Mini>();

const miniWindow = (mini: Mini): Option.Option<BrowserWindow> =>
  Mini.$is("Closed")(mini) || Mini.$is("Failed")(mini) ? Option.none() : Option.some(mini.window);

const show = (target: BrowserWindow) =>
  Effect.sync(() => {
    if (target.isDestroyed()) return;
    if (target.isMinimized()) target.restore();
    target.show();
    target.focus();
  });

export interface ShellApi {
  readonly main: BrowserWindow;
  readonly mini: Effect.Effect<Mini>;
  readonly roleOf: (sender: WebContents) => Role;
  readonly reveal: Effect.Effect<void>;
  readonly openMini: Effect.Effect<void>;
  readonly closeMini: Effect.Effect<void>;
  readonly windows: Effect.Effect<ReadonlyArray<BrowserWindow>>;
  readonly broadcast: (snapshot: Snapshot, except: Option.Option<number>) => Effect.Effect<void>;
  readonly sendAll: (channel: string, value: unknown) => Effect.Effect<void>;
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
    const mini = yield* Ref.make<Mini>(Mini.Closed());
    yield* Effect.addFinalizer(() =>
      Ref.get(mini).pipe(
        Effect.map((state) => Option.map(miniWindow(state), (window) => window.destroy())),
      ),
    );

    const windows = Ref.get(mini).pipe(
      Effect.map((state) =>
        [main, ...Option.toArray(miniWindow(state))].filter((window) => !window.isDestroyed()),
      ),
    );

    const reveal = Ref.get(mini).pipe(
      Effect.flatMap((state) => show(Mini.$is("Open")(state) ? state.window : main)),
    );

    const settleClosed = Ref.update(mini, (state) =>
      Mini.$is("Failed")(state) ? state : Mini.Closed(),
    ).pipe(Effect.andThen(show(main)));

    const loadMini = (window: BrowserWindow) =>
      loadRenderer(window, devUrl, "mini").pipe(
        Effect.andThen(
          Ref.modify(mini, (state): readonly [boolean, Mini] =>
            Mini.$is("Loading")(state) && state.window === window
              ? [true, Mini.Open({ window })]
              : [false, state],
          ),
        ),
        Effect.flatMap((opened) =>
          Effect.sync(() => {
            if (opened && !main.isDestroyed()) main.hide();
          }),
        ),
        Effect.catchTag("RendererLoadError", (error) =>
          Effect.logError("Could not open the mini view", error).pipe(
            Effect.andThen(
              Ref.update(mini, (state) =>
                Mini.$is("Loading")(state) && state.window === window
                  ? Mini.Failed({ reason: String(error.cause) })
                  : state,
              ),
            ),
            Effect.andThen(
              Effect.sync(() => {
                if (!window.isDestroyed()) window.destroy();
              }),
            ),
            Effect.andThen(show(main)),
          ),
        ),
      );

    const openMini = Effect.gen(function* () {
      const state = yield* Ref.get(mini);
      if (Mini.$is("Open")(state)) {
        yield* show(state.window);
        return;
      }
      if (Mini.$is("Loading")(state) || Mini.$is("Closing")(state)) return;
      const window = makeMiniWindow();
      yield* Ref.set(mini, Mini.Loading({ window }));
      yield* watchRenderer(window, "mini");
      window.once("closed", () => run(settleClosed));
      yield* loadMini(window).pipe(Effect.forkScoped);
    }).pipe(Effect.provideService(Scope.Scope, scope));

    const closeMini = Effect.gen(function* () {
      const state = yield* Ref.get(mini);
      if (!Mini.$is("Open")(state) && !Mini.$is("Loading")(state)) return;
      yield* Ref.set(mini, Mini.Closing({ window: state.window }));
      if (!state.window.isDestroyed()) state.window.close();
    });

    const sendAll = (channel: string, value: unknown) =>
      Effect.map(windows, (all) => {
        for (const window of all) window.webContents.send(channel, value);
      });

    const shell: ShellApi = {
      main,
      mini: Ref.get(mini),
      roleOf: (sender) => (sender === main.webContents ? "main" : "mini"),
      reveal,
      openMini,
      closeMini,
      windows,
      broadcast: (snapshot, except) =>
        Effect.map(windows, (all) => {
          for (const window of all)
            if (!Option.contains(except, window.webContents.id))
              window.webContents.send(channels.changed, snapshot);
        }),
      sendAll,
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
