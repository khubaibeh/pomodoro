import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, Schema } from "effect";
import { ChildProcess } from "effect/process";
import { createRequire } from "node:module";
import { createServer } from "vite-plus";

class BuildError extends Schema.TaggedError<BuildError>()("BuildError", {
  script: Schema.String,
  exitCode: Schema.Number,
}) {}

class DevServerUrlMissing extends Schema.TaggedError<DevServerUrlMissing>()(
  "DevServerUrlMissing",
  {},
) {}

const output = { stdout: "inherit", stderr: "inherit" } as const;

const bunRun = (script: string) =>
  ChildProcess.make("bun", ["run", script], output).pipe(
    Effect.flatMap((build) => build.exitCode),
    Effect.filterOrFail(
      (exitCode) => exitCode === 0,
      (exitCode) => new BuildError({ script, exitCode }),
    ),
    Effect.scoped,
  );

const startDevServer = Effect.acquireRelease(
  Effect.promise(async () => {
    const server = await createServer();
    await server.listen();
    server.printUrls();
    return server;
  }),
  (server) => Effect.promise(() => server.close()),
);

const program = Effect.gen(function* () {
  yield* bunRun("build:main");
  yield* bunRun("build:preload");
  const server = yield* startDevServer;
  const url = yield* Effect.fromNullishOr(server.resolvedUrls?.local[0]).pipe(
    Effect.mapError(() => new DevServerUrlMissing()),
  );
  const electronPath = yield* Schema.decodeUnknownEffect(Schema.String)(
    createRequire(import.meta.url)("electron"),
  );
  const electron = yield* ChildProcess.make(electronPath, ["."], {
    ...output,
    env: { POMODORO_DEV_URL: url },
    extendEnv: true,
    windowsHide: false,
  });
  yield* electron.exitCode;
}).pipe(Effect.scoped, Effect.provide(NodeServices.layer));

NodeRuntime.runMain(program);
