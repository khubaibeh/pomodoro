import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { initialState } from "@pomodoro/core/model";
import { frozenClock } from "@pomodoro/core/clock";
import { makeSeedState } from "@pomodoro/core/seed";
import {
  Clock,
  Config,
  Effect,
  Layer,
  Logger,
  type LogLevel,
  Option,
  References,
  Schema,
  Stream,
} from "effect";
import { app, Menu } from "electron";
import { randomUUID } from "node:crypto";
import * as NodePath from "node:path";
import { fixedNowVar, testHooksVar } from "../preload/api.ts";
import { Data } from "./db/data.ts";
import { type IpcOptions, registerIpc } from "./ipc.ts";
import { Protection } from "./protection/protection.ts";
import { runStatus } from "./status/tray.ts";
import { subscribe } from "./system/events.ts";
import { fileLogger } from "./system/log-file.ts";
import { announceSettles, Notifier } from "./system/notify.ts";
import { pauseOnSuspend } from "./system/power.ts";
import { Shell } from "./windows/shell.ts";

const appId = "dev.khubaib.pomodoro";

const userData = (name: string) => NodePath.join(app.getPath("userData"), name);

const keepRunningUntilFlushed = () => undefined;

class StartupError extends Schema.TaggedError<StartupError, { readonly brand: unique symbol }>()(
  "StartupError",
  {
    cause: Schema.Defect(),
  },
) {}

const whenReady = Effect.tryPromise({
  try: () => app.whenReady(),
  catch: (cause) => new StartupError({ cause }),
});

const logUnexpected = Effect.gen(function* () {
  const failures = yield* subscribe<readonly [string, unknown]>((emit) => {
    const thrown = (error: unknown) => emit(["Unexpected error", error]);
    const rejected = (reason: unknown) => emit(["Unexpected rejected promise", reason]);
    process.on("uncaughtException", thrown);
    process.on("unhandledRejection", rejected);
    return () => {
      process.off("uncaughtException", thrown);
      process.off("unhandledRejection", rejected);
    };
  });
  yield* failures.pipe(
    Stream.runForEach(([message, cause]) => Effect.logError(message, cause)),
    Effect.forkScoped,
  );
});

const onSecondInstance = (reveal: () => void) =>
  Effect.acquireRelease(
    Effect.sync(() => app.on("second-instance", reveal)),
    () => Effect.sync(() => app.off("second-instance", reveal)),
  );

const fallbackState = (dev: boolean) =>
  dev
    ? Effect.map(Clock.currentTimeMillis, (now) => makeSeedState(now, randomUUID))
    : Effect.succeed(initialState);

const companion = (options: IpcOptions) =>
  Effect.gen(function* () {
    const shell = yield* Shell;
    const data = yield* Data;
    const run = Effect.runForkWith(yield* Effect.context());
    yield* registerIpc(options);
    yield* announceSettles;
    yield* runStatus;
    yield* pauseOnSuspend;
    yield* data.keepSettled;
    yield* onSecondInstance(() => run(shell.reveal));
    yield* Effect.raceFirst(shell.closed, shell.load.pipe(Effect.andThen(Effect.never)));
  });

const loggers = (dev: boolean, level: LogLevel.LogLevel) =>
  Layer.merge(
    Logger.layer(
      dev ? [fileLogger(userData("logs")), Logger.consolePretty()] : [fileLogger(userData("logs"))],
    ),
    Layer.succeed(References.MinimumLogLevel, level),
  );

const program = Effect.gen(function* () {
  const devUrl = yield* Config.option(Config.URL("POMODORO_DEV_URL"));
  const dev = Option.isSome(devUrl);
  if (dev) app.setPath("userData", `${app.getPath("userData")}-dev`);
  if (!app.requestSingleInstanceLock()) return;
  const csvTarget = yield* Config.option(Config.String("POMODORO_E2E_CSV"));
  const testHooks = yield* Config.Boolean(testHooksVar).pipe(Config.withDefault(false));
  const fixedNow = yield* Config.option(Config.Date(fixedNowVar));
  const level = yield* Config.LogLevel("COMPANION_LOG_LEVEL").pipe(
    Config.withDefault<LogLevel.LogLevel>(app.isPackaged ? "Info" : "Debug"),
  );
  const clock = yield* Clock.Clock;
  const base = Layer.mergeAll(
    Data.layer(
      { database: userData("companion.db"), legacy: userData("state.json") },
      fallbackState(dev),
    ),
    Shell.layer(devUrl, userData("window.json")),
  );
  const notifier = Notifier.layer.pipe(Layer.provideMerge(base));
  const services = Protection.layer.pipe(Layer.provideMerge(notifier));
  yield* Effect.gen(function* () {
    yield* logUnexpected;
    app.setAppUserModelId(appId);
    app.on("window-all-closed", keepRunningUntilFlushed);
    yield* whenReady;
    if (!dev) Menu.setApplicationMenu(null);
    yield* companion({ csvTarget, testHooks }).pipe(Effect.provide(services));
  }).pipe(
    Effect.provide(loggers(dev, level)),
    Effect.provideService(
      Clock.Clock,
      Option.match(fixedNow, {
        onNone: () => clock,
        onSome: (at) => frozenClock(clock, at.getTime()),
      }),
    ),
  );
}).pipe(
  Effect.scoped,
  Effect.provide(NodeServices.layer),
  Effect.ensuring(Effect.sync(() => app.quit())),
);

NodeRuntime.runMain(program);
