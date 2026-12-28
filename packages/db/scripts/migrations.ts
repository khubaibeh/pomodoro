import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Effect, FileSystem, Schema } from "effect";
import { ChildProcess } from "effect/process";

class GenerateFailed extends Schema.TaggedError<GenerateFailed>()("GenerateFailed", {
  step: Schema.String,
}) {}

const target = "src/schema/migrations.ts";

const run = (step: string) =>
  ChildProcess.make(step, { stdout: "inherit", stderr: "inherit", shell: true }).pipe(
    Effect.flatMap((child) => child.exitCode),
    Effect.filterOrFail(
      (code) => code === 0,
      () => new GenerateFailed({ step }),
    ),
    Effect.scoped,
  );

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  yield* run("drizzle-kit generate");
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
