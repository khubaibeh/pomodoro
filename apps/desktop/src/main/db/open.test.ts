import { NodeServices } from "@effect/platform-node";
import { type AppState, ClockTime, TaskId, initialState } from "@pomodoro/core/model";
import { Database, DbError, type Sqlite, attempt } from "@pomodoro/db/database";
import { Db } from "@pomodoro/db/db";
import { migrate } from "@pomodoro/db/migrate";
import { Effect, Layer, References } from "effect";
import * as NodeFs from "node:fs";
import * as NodeOs from "node:os";
import * as NodePath from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { type Access, databaseLayer } from "./driver.ts";
import { type LayerFor, openData } from "./open.ts";

const saved: AppState = {
  ...initialState,
  tasks: [
    {
      id: TaskId.make("task-1"),
      name: "Keep me",
      project: "Work",
      due: ClockTime.make("17:00"),
      steps: [],
      done: false,
    },
  ],
};

let dir = "";

const paths = () => ({
  database: NodePath.join(dir, "companion.db"),
  legacy: NodePath.join(dir, "state.json"),
});

const quiet = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(Effect.provideService(References.MinimumLogLevel, "None"));

const writeSaved = () =>
  Effect.runPromise(
    quiet(
      Effect.gen(function* () {
        yield* migrate;
        const db = yield* Db.make;
        yield* db.replace(saved);
      }).pipe(Effect.provide(databaseLayer(paths().database, "write"))),
    ),
  );

const raw = <A>(use: (db: Sqlite) => PromiseLike<A>) =>
  Effect.runPromise(
    quiet(
      Effect.gen(function* () {
        const db = yield* Database;
        return yield* attempt("test.raw", () => use(db));
      }).pipe(Effect.provide(databaseLayer(paths().database, "write"))),
    ),
  );

const busy = new DbError({
  operation: "open",
  cause: Object.assign(new Error("database is locked"), { errcode: 5 }),
});

const lockedFor = (times: number) => {
  const calls = { count: 0 };
  const layerFor: LayerFor = (path: string, access: Access) => {
    if (path === ":memory:") return databaseLayer(path, access);
    calls.count += 1;
    return calls.count <= times
      ? Layer.effect(Database, Effect.fail(busy))
      : databaseLayer(path, access);
  };
  return { calls, layerFor };
};

const settle = (state: { settled: boolean }): Promise<void> =>
  state.settled ? Promise.resolve() : vi.advanceTimersByTimeAsync(100).then(() => settle(state));

const open = async (layerFor?: LayerFor) => {
  const state = { settled: false };
  const done = Effect.runPromise(
    quiet(
      Effect.scoped(
        Effect.gen(function* () {
          const opened = yield* openData(paths(), Effect.succeed(initialState), layerFor);
          return { storage: opened.storage, state: opened.state };
        }),
      ),
    ).pipe(Effect.provide(NodeServices.layer)),
  ).finally(() => {
    state.settled = true;
  });
  await settle(state);
  return done;
};

const leftovers = () => NodeFs.readdirSync(dir).filter((name) => name.endsWith(".bad"));

beforeEach(() => {
  dir = NodeFs.mkdtempSync(NodePath.join(NodeOs.tmpdir(), "companion-open-"));
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  NodeFs.rmSync(dir, { recursive: true, force: true });
});

describe("a locked database", () => {
  it("opens once the lock clears", async () => {
    await writeSaved();
    const locked = lockedFor(2);
    const opened = await open(locked.layerFor);
    expect(opened.storage).toEqual({ _tag: "Writable" });
    expect(opened.state.tasks.map((task) => task.name)).toEqual(["Keep me"]);
    expect(locked.calls.count).toBeGreaterThan(2);
    expect(leftovers()).toEqual([]);
  });

  it("gives up after five retries and keeps changes in memory", async () => {
    await writeSaved();
    const before = NodeFs.readFileSync(paths().database);
    const locked = lockedFor(Number.POSITIVE_INFINITY);
    const opened = await open(locked.layerFor);
    expect(opened.storage).toEqual({
      _tag: "Memory",
      cause: "Another program is holding the database",
    });
    expect(locked.calls.count).toBe(6);
    expect(leftovers()).toEqual([]);
    expect(NodeFs.readFileSync(paths().database).equals(before)).toBe(true);
  });
});

describe("data the app cannot read", () => {
  it("keeps the file when one row is bad", async () => {
    await writeSaved();
    await raw((db) => db.run("update tasks set due = '29:00'"));
    const opened = await open();
    expect(opened.storage).toEqual({ _tag: "Memory", cause: "Some saved data could not be read" });
    expect(leftovers()).toEqual([]);
    expect(await raw((db) => db.all("select name, due from tasks"))).toEqual([
      ["Keep me", "29:00"],
    ]);
  });

  it("keeps the file when a migration fails", async () => {
    await writeSaved();
    await raw((db) =>
      db.run(
        "delete from __drizzle_migrations where id in (select id from __drizzle_migrations order by created_at desc limit 2)",
      ),
    );
    const opened = await open();
    expect(opened.storage).toEqual({
      _tag: "Memory",
      cause: "The saved data could not be upgraded",
    });
    expect(leftovers()).toEqual([]);
    expect(await raw((db) => db.all("select name from tasks"))).toEqual([["Keep me"]]);
  });

  it("moves a damaged file aside and starts fresh", async () => {
    NodeFs.writeFileSync(paths().database, "this is not a database ".repeat(40));
    const opened = await open();
    expect(opened.storage).toEqual({ _tag: "Recovered", badPath: `${paths().database}.bad` });
    expect(leftovers()).toEqual(["companion.db.bad"]);
  });
});
