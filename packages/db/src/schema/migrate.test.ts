import { encodeAppStateJson } from "@pomodoro/core/model";
import { readAppStateJson } from "@pomodoro/core/migrate";
import { makeSeedState } from "@pomodoro/core/seed";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Effect, Layer, Option, Result } from "effect";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vite-plus/test";
import { Database, type DbError } from "../database.ts";
import { Db } from "../db.ts";
import { drizzleOver } from "../node.ts";
import { latestSchema, migrate, schemaStatus } from "./migrate.ts";
import { migrations } from "./migrations.ts";

const t0 = new Date(2026, 11, 28, 11, 12).getTime();

let count = 0;

const seed = makeSeedState(t0, () => `id-${++count}`);

const withConnection = <A>(
  use: (connection: DatabaseSync) => Effect.Effect<A, DbError, Database>,
) => {
  const connection = new DatabaseSync(":memory:");
  return Effect.runPromise(
    use(connection).pipe(
      Effect.provide(Layer.succeed(Database, drizzleOver(connection))),
      Effect.ensuring(Effect.sync(() => connection.close())),
    ),
  );
};

const tableNames = (connection: DatabaseSync) =>
  connection
    .prepare("select name from sqlite_master where type = 'table' order by name")
    .all()
    .map((row) => row["name"]);

describe("schema migrations", () => {
  it("match the files drizzle-kit wrote", () => {
    const files = readMigrationFiles({ migrationsFolder: "drizzle" }).map((migration) => ({
      created: migration.folderMillis,
      hash: migration.hash,
      statements: migration.sql,
    }));
    expect(migrations).toEqual(files);
  });

  it("bring a new database to the latest schema once", async () => {
    const outcome = await withConnection((connection) =>
      Effect.gen(function* () {
        const before = yield* schemaStatus;
        yield* migrate;
        yield* migrate;
        return { before, after: yield* schemaStatus, tables: tableNames(connection) };
      }),
    );
    expect(outcome.before).toBe("behind");
    expect(outcome.after).toBe("current");
    expect(outcome.tables).toEqual([
      "__drizzle_migrations",
      "companion",
      "habit_days",
      "habits",
      "presets",
      "ratings",
      "sessions",
      "settings",
      "steps",
      "tasks",
      "timer",
    ]);
  });

  it("see a schema newer than this app", async () => {
    const status = await withConnection((connection) =>
      Effect.gen(function* () {
        yield* migrate;
        connection
          .prepare("insert into __drizzle_migrations (hash, created_at) values (?, ?)")
          .run("later", latestSchema + 1);
        return yield* schemaStatus;
      }),
    );
    expect(status).toBe("newer");
  });

  it("leave a database empty when a statement fails", async () => {
    const tables = await withConnection((connection) =>
      Effect.gen(function* () {
        connection.exec("create table tasks (id text)");
        yield* Effect.ignore(migrate);
        return tableNames(connection);
      }),
    );
    expect(tables).toEqual(["tasks"]);
  });
});

const imported = (text: string) =>
  withConnection(() =>
    Effect.gen(function* () {
      yield* migrate;
      const db = yield* Db.make;
      const read = readAppStateJson(text);
      if (Result.isFailure(read)) return Option.none();
      yield* db.replace(read.success);
      return yield* db.load;
    }),
  );

describe("state file import", () => {
  it("keeps the current file as it was", async () => {
    expect(await imported(encodeAppStateJson(seed))).toEqual(Option.some(seed));
  });

  it("reads a version 1 file through the core chain", async () => {
    const text = JSON.stringify({
      ...seed,
      version: undefined,
      celebratedStage: undefined,
      settings: { ...seed.settings, soundFocusOnly: undefined },
    });
    const read = readAppStateJson(text);
    expect(Result.isSuccess(read)).toBe(true);
    expect(await imported(text)).toEqual(
      Result.isSuccess(read) ? Option.some(read.success) : Option.none(),
    );
  });
});
