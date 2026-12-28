import { Context, Effect, FileSystem, Option, Schedule, Schema } from "effect";
import type * as Scope from "effect/Scope";
import { ChildProcess } from "effect/process";
import { createRequire } from "node:module";
import * as NodeNet from "node:net";
import * as NodePath from "node:path";
import type { AppState } from "@pomodoro/core/model";
import { fixedNowVar, testHooksVar } from "../../../src/preload/api.ts";
import { type Page, connectPage } from "./cdp.ts";
import { CheckError, waitFor } from "./check.ts";
import { writeData } from "./data.ts";

export const appDir = NodePath.resolve(import.meta.dirname, "..", "..", "..");

export const outputDir = NodePath.join(appDir, "e2e-output");

export const packagedExe = NodePath.join(appDir, "release", "win-unpacked", "Companion.exe");

export const Build = Context.Reference<{ readonly packaged: boolean }>("e2e/Build", {
  defaultValue: () => ({ packaged: false }),
});

const Version = Schema.Struct({ webSocketDebuggerUrl: Schema.String });

const parseVersion = Schema.decodeUnknownOption(Version);

const getJson = (url: string) =>
  Effect.tryPromise(async () => {
    const response = await fetch(url);
    return response.json();
  });

const Target = Schema.Struct({
  type: Schema.String,
  url: Schema.String,
  webSocketDebuggerUrl: Schema.optional(Schema.String),
});

export type Target = typeof Target.Type;

const parseTargets = Schema.decodeUnknownOption(Schema.Array(Target));

const freePort = Effect.callback<number>((resume) => {
  const server = NodeNet.createServer();
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    server.close(() => resume(Effect.succeed(port)));
  });
});

const isMini = (target: Target) => target.url.includes("#/mini");

const isPage = (target: Target) => target.type === "page" && target.url.startsWith("file:");

export const mainTarget = (targets: ReadonlyArray<Target>) =>
  Option.fromNullishOr(targets.find((target) => isPage(target) && !isMini(target)));

export const miniTarget = (targets: ReadonlyArray<Target>) =>
  Option.fromNullishOr(targets.find((target) => isPage(target) && isMini(target)));

export interface Running {
  readonly csvPath: string;
  readonly main: Page;
  readonly mainProcess: Effect.Effect<Page, unknown, Scope.Scope>;
  readonly browser: Effect.Effect<Page, unknown, Scope.Scope>;
  readonly targets: Effect.Effect<ReadonlyArray<Target>>;
  readonly shot: (name: string) => Effect.Effect<void, unknown>;
  readonly close: Effect.Effect<void, unknown>;
}

const childEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => key !== "POMODORO_DEV_URL" && key !== "ELECTRON_RUN_AS_NODE",
    ),
  );

const command = Effect.gen(function* () {
  const { packaged } = yield* Build;
  if (packaged) return { file: packagedExe, args: [] };
  const electronPath = yield* Schema.decodeUnknownEffect(Schema.String)(
    createRequire(import.meta.url)("electron"),
  );
  return { file: electronPath, args: ["."] };
});

export interface LaunchOptions {
  readonly seed?: AppState;
  readonly fixedNow?: Date;
}

export const launch = (profile: string, scenario: string, options: LaunchOptions = {}) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if (options.seed !== undefined) yield* writeData(profile, options.seed);
    const clockEnv =
      options.fixedNow === undefined ? {} : { [fixedNowVar]: options.fixedNow.toISOString() };
    const port = yield* freePort;
    const inspectPort = yield* freePort;
    const csvPath = NodePath.join(profile, "export.csv");
    const { file, args } = yield* command;
    const electron = yield* ChildProcess.make(
      file,
      [
        ...args,
        `--user-data-dir=${profile}`,
        `--remote-debugging-port=${port}`,
        `--inspect=${inspectPort}`,
      ],
      {
        cwd: appDir,
        env: { ...childEnv(), POMODORO_E2E_CSV: csvPath, [testHooksVar]: "true", ...clockEnv },
        extendEnv: false,
        stdout: "ignore",
        stderr: "ignore",
      },
    );

    const socketOf = (url: string) =>
      waitFor(
        `a debug socket at ${url}`,
        getJson(url).pipe(
          Effect.map((raw) =>
            Option.orElse(
              Option.map(parseVersion(raw), (found) => found.webSocketDebuggerUrl),
              () =>
                Option.flatMap(parseTargets(raw), (all) =>
                  Option.fromNullishOr(all[0]?.webSocketDebuggerUrl),
                ),
            ),
          ),
          Effect.orElseSucceed(() => Option.none<string>()),
        ),
      );

    const mainProcess = Effect.flatMap(
      socketOf(`http://127.0.0.1:${inspectPort}/json/list`),
      connectPage,
    );

    const browser = Effect.flatMap(socketOf(`http://127.0.0.1:${port}/json/version`), connectPage);

    const targets = getJson(`http://127.0.0.1:${port}/json/list`).pipe(
      Effect.map((raw) => Option.getOrElse(parseTargets(raw), () => [])),
      Effect.orElseSucceed((): ReadonlyArray<Target> => []),
    );

    const socketUrl = yield* waitFor(
      "the main window opens",
      Effect.map(targets, (all) =>
        Option.flatMap(mainTarget(all), (target) =>
          Option.fromNullishOr(target.webSocketDebuggerUrl),
        ),
      ),
      "30 seconds",
    );
    const main = yield* connectPage(socketUrl);
    yield* main.send("DOM.enable");
    yield* main.send("Accessibility.enable");
    yield* waitFor(
      "the app loads its state",
      main
        .evaluate(
          `document.readyState === "complete" && typeof window.companion?.loadSnapshot === "function" && (document.body?.childElementCount ?? 0) > 0`,
        )
        .pipe(Effect.map((ready) => (ready === true ? Option.some(true) : Option.none()))),
    );

    const shot = (name: string) =>
      Effect.gen(function* () {
        yield* fs.makeDirectory(outputDir, { recursive: true });
        const png = yield* main.screenshot;
        yield* fs.writeFile(NodePath.join(outputDir, `${scenario}-${name}.png`), png);
      });

    const close = Effect.gen(function* () {
      yield* main.evaluate("window.close()").pipe(Effect.ignore);
      yield* electron.exitCode.pipe(
        Effect.timeoutOrElse({
          duration: "15 seconds",
          orElse: () =>
            electron
              .kill({ forceKillAfter: "3 seconds" })
              .pipe(
                Effect.andThen(
                  Effect.fail(new CheckError({ message: "The app did not quit on its own" })),
                ),
              ),
        }),
      );
    });

    const running: Running = {
      csvPath,
      main,
      mainProcess,
      browser,
      targets,
      shot,
      close,
    };
    return running;
  });

export const withProfile = <A, E, R>(use: (profile: string) => Effect.Effect<A, E, R>) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    return yield* Effect.acquireUseRelease(
      fs.makeTempDirectory({ prefix: "companion-e2e-" }),
      use,
      (profile) =>
        fs.remove(profile, { recursive: true }).pipe(
          Effect.retry({ schedule: Schedule.spaced("500 millis"), times: 10 }),
          Effect.catchTag("PlatformError", (error) =>
            Effect.logWarning("Could not remove a test profile", error),
          ),
        ),
    );
  });
