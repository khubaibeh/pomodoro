import { Mode, Pet, SessionStatus, encodeAppStateJson } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { readAppStateJson } from "@pomodoro/core/migrate";
import { makeSeedState } from "@pomodoro/core/seed";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Effect, Layer, Option, Result } from "effect";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vite-plus/test";
import { Database, type DbError, type StateRejected } from "../database.ts";
import { Db } from "../db.ts";
import { drizzleOver } from "../node.ts";
import { latestSchema, migrate, schemaStatus } from "./migrate.ts";
import { migrations } from "./migrations.ts";
import { modes, pets, statuses } from "./tables.ts";

const t0 = new Date(2026, 11, 28, 11, 12).getTime();

let count = 0;

const seed = makeSeedState(t0, () => `id-${++count}`);

const withConnection = <A>(
  use: (connection: DatabaseSync) => Effect.Effect<A, DbError | StateRejected, Database>,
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

const upgraded = (setup: (connection: DatabaseSync) => void) =>
  withConnection((connection) =>
    Effect.gen(function* () {
      const [first] = migrations;
      if (first === undefined) throw new Error("expected the first migration");
      for (const statement of first.statements) connection.exec(statement);
      connection.exec(
        "create table __drizzle_migrations (id integer primary key, hash text not null, created_at numeric)",
      );
      connection
        .prepare("insert into __drizzle_migrations (hash, created_at) values (?, ?)")
        .run(first.hash, first.created);
      setup(connection);
      yield* migrate;
      return connection
        .prepare("select *, (select mode from sessions where id = 's2') as manual from timer")
        .get();
    }),
  );

const oldRows = (connection: DatabaseSync, timer: string) => {
  connection.exec(
    "insert into presets values ('classic', 0, 'Classic', 25, 5, 15, 4, 1);" +
      "insert into sessions values ('s1', 0, null, 0, 60000, 60000, 'Completed', 1500000, 0, '', 'Pomodoro', 0);" +
      "insert into sessions values ('s2', 1, null, 0, 60000, 60000, 'Manual', 0, 0, '', 'Pomodoro', 0);",
  );
  connection.exec(`insert into timer values ${timer}`);
};

describe("timer upgrade", () => {
  it("turns a pending review into an AwaitingReview row", async () => {
    const row = await upgraded((connection) =>
      oldRows(
        connection,
        "(1, 'Idle', null, null, null, null, null, null, 'classic', 'Pomodoro', 1, 's1', null)",
      ),
    );
    expect(row).toMatchObject({ kind: "AwaitingReview", review: "s1", plan_work: null });
  });

  it("turns the break-over notice into a BreakOver row", async () => {
    const row = await upgraded((connection) =>
      oldRows(
        connection,
        "(1, 'Idle', null, null, null, null, null, null, 'classic', 'Pomodoro', 1, null, 'BreakOver')",
      ),
    );
    expect(row).toMatchObject({ kind: "BreakOver", review: null });
  });

  it("locks the preset of a running session into its plan", async () => {
    const row = await upgraded((connection) =>
      oldRows(
        connection,
        "(1, 'Running', 'Focus', 0, 1500000, 0, 0, null, 'classic', 'Pomodoro', 1, null, null)",
      ),
    );
    expect(row).toMatchObject({
      kind: "Running",
      since: 0,
      plan_work: 25,
      plan_every: 4,
      plan_auto: 1,
    });
  });

  it("clears the mode of manual sessions", async () => {
    const row = await upgraded((connection) =>
      oldRows(
        connection,
        "(1, 'Idle', null, null, null, null, null, null, 'classic', 'Pomodoro', 0, null, null)",
      ),
    );
    expect(row).toMatchObject({ kind: "Ready", manual: null });
  });
});

describe("timer row checks", () => {
  it("reject a running row with no start time", async () => {
    const failed = await withConnection((connection) =>
      Effect.gen(function* () {
        yield* migrate;
        connection.exec("insert into presets values ('classic', 0, 'Classic', 25, 5, 15, 4, 0)");
        return Result.isFailure(
          Result.try(() =>
            connection.exec(
              "insert into timer (id, kind, phase, started_at, target, banked, since, preset_id, mode, round) values (1, 'Running', 'Focus', 0, 1, 0, null, 'classic', 'Pomodoro', 0)",
            ),
          ),
        );
      }),
    );
    expect(failed).toBe(true);
  });
});

const before = (connection: DatabaseSync, applied: number) => {
  connection.exec("pragma foreign_keys = on");
  connection.exec(
    "create table __drizzle_migrations (id integer primary key, hash text not null, created_at numeric)",
  );
  for (const migration of migrations.slice(0, applied)) {
    for (const statement of migration.statements) connection.exec(statement);
    connection
      .prepare("insert into __drizzle_migrations (hash, created_at) values (?, ?)")
      .run(migration.hash, migration.created);
  }
};

const reviewing = Engine.endEarly(Engine.startFocus(seed, { now: t0, newId: () => "unused" }), {
  now: t0 + 60_000,
  newId: () => "review",
});

describe("row checks upgrade", () => {
  it("keeps steps, habit days and the pending review while tables are rebuilt", async () => {
    const outcome = await withConnection((connection) =>
      Effect.gen(function* () {
        before(connection, 3);
        const db = yield* Db.make;
        yield* db.replace(reviewing);
        yield* migrate;
        return {
          loaded: yield* db.load,
          foreignKeys: connection.prepare("pragma foreign_keys").get(),
        };
      }),
    );
    expect(reviewing.tasks.some((task) => task.steps.length > 0)).toBe(true);
    expect(reviewing.habits.some((habit) => habit.done.length > 0)).toBe(true);
    expect(outcome.loaded).toEqual(Option.some(reviewing));
    expect(outcome.foreignKeys).toEqual({ foreign_keys: 1 });
  });

  it("trims session notes that were saved with trailing space", async () => {
    const loaded = await withConnection((connection) =>
      Effect.gen(function* () {
        before(connection, 3);
        const db = yield* Db.make;
        yield* db.replace(reviewing);
        connection.exec("update sessions set note = 'Good run' || char(10) || ' '");
        yield* migrate;
        return yield* db.load;
      }),
    );
    expect(Option.map(loaded, (state) => state.log.map((row) => row.note))).toEqual(
      Option.some(reviewing.log.map(() => "Good run")),
    );
  });

  it("refuses rows the app could not read back", async () => {
    const failures = await withConnection((connection) =>
      Effect.gen(function* () {
        yield* migrate;
        const db = yield* Db.make;
        yield* db.replace(seed);
        return [
          "update tasks set project = ''",
          "update tasks set name = ' padded '",
          "update tasks set due = 'late'",
          "update sessions set stars = 9",
          "update sessions set note = 'note '",
          "update presets set every = 1",
          "update settings set goal = 0",
          "update companion set pet = 'cat'",
          "insert into ratings values ('soon', 3)",
        ].filter((statement) => Result.isFailure(Result.try(() => connection.exec(statement))));
      }),
    );
    expect(failures).toHaveLength(9);
  });

  it("list the same names as the core model", () => {
    expect(modes).toEqual(Mode.literals);
    expect(statuses).toEqual(SessionStatus.literals);
    expect(pets).toEqual(Pet.literals);
  });
});
