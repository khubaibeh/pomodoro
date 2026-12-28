import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect, Schema } from "effect";
import { ChildProcess } from "effect/process";
import { createRequire } from "node:module";
import { createServer } from "vite-plus";
import { bundleNode } from "./build/bundle.ts";

class DevServerError extends Schema.TaggedError<
  DevServerError,
  { readonly brand: unique symbol }
>()("DevServerError", { cause: Schema.Defect() }) {}

class DevServerUrlMissing extends Schema.TaggedError<
  DevServerUrlMissing,
  { readonly brand: unique symbol }
>()("DevServerUrlMissing", {}) {}

const output = { stdout: "inherit", stderr: "inherit" } as const;

const startDevServer = Effect.acquireRelease(
  Effect.tryPromise({
    try: async () => {
      const server = await createServer();
      await server.listen();
      return server;
    },
    catch: (cause) => new DevServerError({ cause }),
  }),
  (server) =>
    Effect.tryPromise({
      try: () => server.close(),
      catch: (cause) => new DevServerError({ cause }),
    }).pipe(
      Effect.catchTag("DevServerError", (error) =>
        Console.error(`The dev server did not close cleanly: ${String(error.cause)}`),
      ),
    ),
);

const program = Effect.gen(function* () {
  yield* bundleNode(false);
  const server = yield* startDevServer;
  const url = yield* Effect.fromNullishOr(server.resolvedUrls?.local[0]).pipe(
    Effect.mapError(() => new DevServerUrlMissing()),
  );
  yield* Console.log(`Renderer dev server: ${url}`);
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
