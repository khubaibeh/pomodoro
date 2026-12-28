import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Console, Effect, FileSystem, Schema, Stream } from "effect";
import { ChildProcess } from "effect/process";

class GenerateFailed extends Schema.TaggedError<
  GenerateFailed,
  { readonly brand: unique symbol }
>()("GenerateFailed", {
  step: Schema.String,
  message: Schema.String,
}) {}

const failurePattern = /^Error:/m;

const needsTerminal = /Interactive prompts require a TTY/;

const target = "src/schema/migrations.ts";

const run = (step: string) =>
  ChildProcess.make(step, { stdout: "inherit", stderr: "inherit", shell: true }).pipe(
    Effect.flatMap((child) => child.exitCode),
    Effect.filterOrFail(
      (code) => code === 0,
      (code) => new GenerateFailed({ step, message: `exited with ${code}` }),
    ),
    Effect.scoped,
  );

const textOf = (stream: Stream.Stream<Uint8Array, unknown>) =>
  stream.pipe(Stream.decodeText, Stream.mkString);

const verdict = (step: string, output: string, code: number) =>
  needsTerminal.test(output)
    ? Effect.fail(
        new GenerateFailed({
          step,
          message:
            "drizzle-kit asked a question, so run pnpm db:generate in an interactive terminal",
        }),
      )
    : code !== 0 || failurePattern.test(output)
      ? Effect.fail(
          new GenerateFailed({ step, message: `drizzle-kit failed with exit code ${code}` }),
        )
      : Effect.void;

const generate = Effect.gen(function* () {
  const step = "drizzle-kit generate";
  const child = yield* ChildProcess.make(step, { stdout: "pipe", stderr: "pipe", shell: true });
  const [out, err, code] = yield* Effect.all(
    [textOf(child.stdout), textOf(child.stderr), child.exitCode],
    { concurrency: "unbounded" },
  );
  yield* Console.log(out.trimEnd());
  if (err.trim() !== "") yield* Console.error(err.trimEnd());
  yield* verdict(step, `${out}\n${err}`, code);
}).pipe(Effect.scoped);

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  yield* generate;
  const migrations = readMigrationFiles({ migrationsFolder: "drizzle" }).map((migration) => ({
    created: migration.folderMillis,
    hash: migration.hash,
    statements: migration.sql,
  }));
  yield* fs.writeFileString(target, `export const migrations = ${JSON.stringify(migrations)};\n`);
  yield* run(`vp fmt ${target}`);
  yield* Effect.logInfo("Wrote the migrations module").pipe(
    Effect.annotateLogs({ migrations: migrations.length }),
  );
});

NodeRuntime.runMain(program.pipe(Effect.provide(NodeServices.layer)));
