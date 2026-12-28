import { celebrate, choosePet } from "@pomodoro/core/companion";
import { addHabit, deleteHabit, toggleHabit } from "@pomodoro/core/habits";
import {
  addManualTime,
  deleteRecord,
  editRecord,
  rateDay,
  setRecordDetails,
} from "@pomodoro/core/history";
import { type AppState, PresetId, initialState } from "@pomodoro/core/model";
import { addPreset, deletePreset, updatePreset } from "@pomodoro/core/presets";
import { makeSeedState } from "@pomodoro/core/seed";
import {
  addStep,
  addTask,
  deleteStep,
  deleteTask,
  editTask,
  toggleStep,
  toggleTask,
} from "@pomodoro/core/tasks";
import * as Engine from "@pomodoro/core/timer";
import { Effect, Exit, Layer, Option, Result } from "effect";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vite-plus/test";
import { Database, type DbError } from "./database.ts";
import { Db, type DbApi } from "./db.ts";
import { drizzleOver } from "./node.ts";
import { migrate } from "./schema/migrate.ts";

const t0 = new Date(2026, 11, 28, 11, 12).getTime();

let count = 0;

const env: Engine.Env = { now: t0, newId: () => `id-${++count}` };

const memory = Layer.effect(
  Database,
  Effect.acquireRelease(
    Effect.sync(() => new DatabaseSync(":memory:")),
    (connection) => Effect.sync(() => connection.close()),
  ).pipe(Effect.map(drizzleOver)),
);

const run = <A>(use: (db: DbApi) => Effect.Effect<A, DbError>) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* migrate;
      return yield* use(yield* Db.make);
    }).pipe(Effect.provide(memory)),
  );

const at = <A>(items: ReadonlyArray<A>, index: number): A => {
  const item = items[index];
  if (item === undefined) throw new Error(`expected an item at ${index}`);
  return item;
};

const success = <A, E>(result: Result.Result<A, E>): A => {
  if (Result.isFailure(result)) throw new Error("expected a success");
  return result.success;
};

const stored = (db: DbApi) =>
  db.load.pipe(
    Effect.map(
      Option.getOrElse((): AppState => {
        throw new Error("expected a stored state");
      }),
    ),
  );

const walk = (db: DbApi, start: AppState, changes: ReadonlyArray<(state: AppState) => AppState>) =>
  Effect.gen(function* () {
    yield* db.replace(start);
    let state = start;
    for (const change of changes) {
      const next = change(state);
      yield* db.commit(state, next);
      expect(yield* stored(db)).toEqual(next);
      state = next;
    }
    return state;
  });

describe("db load and replace", () => {
  it("finds nothing in a new database", async () => {
    expect(await run((db) => db.load)).toEqual(Option.none());
  });

  it("stores and loads the seed as it was", async () => {
    const seed = makeSeedState(t0, env.newId);
    expect(await run((db) => db.replace(seed).pipe(Effect.andThen(stored(db))))).toEqual(seed);
  });

  it("clears back to the first state", async () => {
    const seed = makeSeedState(t0, env.newId);
    const cleared = await run((db) =>
      db.replace(seed).pipe(Effect.andThen(db.clear), Effect.andThen(stored(db))),
    );
    expect(cleared).toEqual(initialState);
  });
});

describe("db commits by group", () => {
  it("tasks and steps", async () => {
    const draft = { name: "Plan", project: "Work", due: "17:00", step: "First" };
    await run((db) =>
      walk(db, initialState, [
        (state) => success(addTask(state, env, draft)).state,
        (state) => success(addTask(state, env, { ...draft, name: "Ship", step: "" })).state,
        (state) => success(addStep(state, env, at(state.tasks, 0).id, "Second")),
        (state) => toggleStep(state, at(state.tasks, 0).id, at(at(state.tasks, 0).steps, 0).id),
        (state) => deleteStep(state, at(state.tasks, 0).id, at(at(state.tasks, 0).steps, 1).id),
        (state) => success(editTask(state, at(state.tasks, 0).id, { ...draft, name: "Plan more" })),
        (state) => toggleTask(state, at(state.tasks, 1).id),
        (state) => deleteTask(state, at(state.tasks, 0).id),
      ]),
    );
  });

  it("sessions", async () => {
    const entry = { taskName: "Call", date: "2026-12-28", start: "09:00", end: "09:30", note: "" };
    await run((db) =>
      walk(db, initialState, [
        (state) => success(addManualTime(state, env, entry)).state,
        (state) =>
          success(addManualTime(state, env, { ...entry, start: "10:00", end: "10:20" })).state,
        (state) =>
          success(editRecord(state, env, at(state.log, 1).id, { ...entry, end: "09:45" })).state,
        (state) => setRecordDetails(state, at(state.log, 0).id, { stars: 4, note: "Good" }),
        (state) =>
          success(addManualTime(state, env, { ...entry, start: "10:30", end: "10:50" })).state,
        (state) =>
          success(
            editRecord(state, env, at(state.log, 0).id, { ...entry, start: "07:00", end: "07:30" }),
          ).state,
        (state) => deleteRecord(state, at(state.log, 1).id),
      ]),
    );
  });

  it("habits", async () => {
    await run((db) =>
      walk(db, initialState, [
        (state) => success(addHabit(state, env, "Stretch")).state,
        (state) => success(addHabit(state, env, "Read")).state,
        (state) => toggleHabit(state, at(state.habits, 0).id, t0),
        (state) => toggleHabit(state, at(state.habits, 0).id, t0 - 86_400_000),
        (state) => toggleHabit(state, at(state.habits, 0).id, t0),
        (state) => deleteHabit(state, at(state.habits, 1).id),
      ]),
    );
  });

  it("ratings", async () => {
    await run((db) =>
      walk(db, initialState, [
        (state) => rateDay(state, t0, 0, 4),
        (state) => rateDay(state, t0, -1, 2),
        (state) => rateDay(state, t0, 0, 5),
        (state) => rateDay(state, t0, 0, 5),
      ]),
    );
  });

  it("presets", async () => {
    const draft = { name: "Study", work: 40, rest: 8, long: 20, every: 3, auto: true };
    await run((db) =>
      walk(db, initialState, [
        (state) => success(addPreset(state, env, draft)).state,
        (state) => success(updatePreset(state, state.presetId, { ...draft, work: 45 })),
        (state) => deletePreset(state, state.presetId),
        (state) => Engine.choosePreset(state, PresetId.make("deep-work")),
      ]),
    );
  });

  it("settings and companion", async () => {
    await run((db) =>
      walk(db, initialState, [
        (state) => ({ ...state, settings: { ...state.settings, dark: true, goal: 90 } }),
        (state) => ({
          ...state,
          settings: { ...state.settings, mix: { ...state.settings.mix, cafe: 40 } },
        }),
        (state) => choosePet(state, "moss"),
        (state) => celebrate({ ...state, celebratedStage: 1 }),
      ]),
    );
  });

  it("the session in progress", async () => {
    const fast = { ...initialState, settings: { ...initialState.settings, fast: true } };
    await run((db) =>
      walk(db, fast, [
        (state) => Engine.startFocus(state, env),
        (state) => Engine.pause(state, { ...env, now: t0 + 1000 }),
        (state) => Engine.resume(state, { ...env, now: t0 + 2000 }),
        (state) => Engine.settle(state, { ...env, now: t0 + 60 * 60_000 }),
        (state) => Engine.saveReview(state, 5, "Done"),
        (state) => Engine.dismissNotice(Engine.setMode(state, "Countdown")),
      ]),
    );
  });
});

describe("db transactions", () => {
  it("rolls back every write when one fails", async () => {
    const seed = makeSeedState(t0, env.newId);
    const outcome = await run((db) =>
      Effect.gen(function* () {
        yield* db.replace(seed);
        const draft = { name: "Plan", project: "Work", due: "17:00", step: "First" };
        const withTask = success(addTask(seed, env, draft)).state;
        const broken: AppState = { ...withTask, presetId: PresetId.make("missing") };
        const exit = yield* Effect.exit(db.commit(seed, broken));
        return { exit, after: yield* stored(db) };
      }),
    );
    expect(Exit.isFailure(outcome.exit)).toBe(true);
    expect(outcome.after).toEqual(seed);
  });

  it("rejects a current preset that no longer exists", async () => {
    const outcome = await run((db) =>
      Effect.gen(function* () {
        yield* db.replace(initialState);
        const broken: AppState = {
          ...initialState,
          presets: [at(initialState.presets, 1)],
        };
        const exit = yield* Effect.exit(db.commit(initialState, broken));
        return { exit, after: yield* stored(db) };
      }),
    );
    expect(Exit.isFailure(outcome.exit)).toBe(true);
    expect(outcome.after).toEqual(initialState);
  });
});
