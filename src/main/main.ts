import { NodeRuntime } from "@effect/platform-node";
import { Config, Effect, Option, Schema } from "effect";
import { app, BrowserWindow } from "electron";
import * as NodePath from "node:path";

class RendererLoadError extends Schema.TaggedError<RendererLoadError>()("RendererLoadError", {
  cause: Schema.Defect(),
}) {}

const openWindow = Effect.acquireRelease(
  Effect.sync(
    () =>
      new BrowserWindow({
        width: 900,
        height: 600,
        title: "Pomodoro",
      }),
  ),
  (window) => Effect.sync(() => window.destroy()),
);

const waitForClose = (window: BrowserWindow) =>
  Effect.callback<void>((resume) => {
    window.once("closed", () => resume(Effect.void));
  });

const loadRenderer = (window: BrowserWindow, devUrl: Option.Option<URL>) =>
  Effect.tryPromise({
    try: () =>
      Option.match(devUrl, {
        onNone: () =>
          window.loadFile(NodePath.join(app.getAppPath(), "dist", "renderer", "index.html")),
        onSome: (url) => window.loadURL(url.href),
      }),
    catch: (cause) => new RendererLoadError({ cause }),
  });

const program = Effect.gen(function* () {
  const devUrl = yield* Config.option(Config.URL("POMODORO_DEV_URL"));
  yield* Effect.promise(() => app.whenReady());
  const window = yield* openWindow;
  yield* Effect.raceFirst(
    waitForClose(window),
    loadRenderer(window, devUrl).pipe(Effect.andThen(Effect.never)),
  );
}).pipe(Effect.scoped, Effect.ensuring(Effect.sync(() => app.quit())));

NodeRuntime.runMain(program);
