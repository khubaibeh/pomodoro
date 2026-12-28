import { type Envelope, type IntentName, expectOf, runIntent } from "@pomodoro/core/intent";
import { type AppState, ClockTime, PresetId, TaskId, initialState } from "@pomodoro/core/model";
import { Storage } from "@pomodoro/core/status";
import * as Engine from "@pomodoro/core/timer";
import { DbError } from "@pomodoro/db/database";
import { Db, type DbApi } from "@pomodoro/db/db";
import { migrate } from "@pomodoro/db/migrate";
import { Effect, Layer, Option, Ref, References, Stream } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { makeData } from "./data.ts";
import { databaseLayer } from "./driver.ts";

const focusMs = 10_000;

const start: AppState = {
  ...initialState,
  presetId: PresetId.make("quick-start"),
  settings: { ...initialState.settings, fast: true },
};

const ids = (prefix: string) => {
  let next = 0;
  return () => {
    next += 1;
    return `${prefix}-${next}`;
  };
};

const running = () => Engine.startFocus(start, { now: Date.now(), newId: ids("start") });

const failingFor = (db: DbApi, failures: number): DbApi => {
  let left = failures;
  return {
    ...db,
    commit: (before, after) => {
      if (left <= 0) return db.commit(before, after);
      left -= 1;
      return Effect.fail(new DbError({ operation: "commit", cause: "the disk is busy" }));
    },
  };
};

const setup = (
  state: AppState,
  options: { readonly failures?: number; readonly storage?: Storage } = {},
) =>
  Effect.gen(function* () {
    const context = yield* Layer.build(databaseLayer(":memory:", "write"));
    const db = yield* Effect.andThen(migrate, Db.make).pipe(
      Effect.provideContext(context),
      Effect.provideService(References.MinimumLogLevel, "Warn"),
    );
    yield* db.replace(state);
    const data = yield* makeData({
      db: failingFor(db, options.failures ?? 0),
      state,
      storage: options.storage ?? Storage.cases.Writable.make({}),
    });
    const announced = yield* Ref.make(0);
    yield* (yield* data.settled).pipe(
      Stream.runForEach(() => Ref.update(announced, (count) => count + 1)),
      Effect.forkScoped,
    );
    return { data, db, announced: Ref.get(announced) };
  });

const envelopeFor = <N extends IntentName>(
  state: AppState,
  name: N,
  input: Parameters<typeof runIntent<N>>[2],
  now: number,
  revision = 0,
): Envelope => {
  const used: Array<string> = [];
  const make = ids("window");
  const ran = runIntent(state, name, input, {
    now,
    newId: () => {
      const id = make();
      used.push(id);
      return id;
    },
  });
  return { name, input, expect: ran.expect, now, ids: used, revision };
};

const run = async <A>(effect: Effect.Effect<A, unknown>, millis = 0) => {
  const done = Effect.runPromise(effect);
  await vi.advanceTimersByTimeAsync(millis);
  return done;
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9, 0) });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("settling", () => {
  it("finishes a due focus by itself and announces it once", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const { data, db, announced } = yield* setup(running());
          yield* data.keepSettled;
          yield* Effect.sleep(focusMs + 3000);
          const { state, revision } = yield* data.snapshot;
          return { state, revision, saved: yield* db.load, announced: yield* announced };
        }),
      ),
      focusMs + 5000,
    );
    expect(Engine.isAwaitingReview(result.state)).toBe(true);
    expect(result.revision).toBe(1);
    expect(result.announced).toBe(1);
    expect(Option.getOrUndefined(result.saved)?.timer).toEqual(result.state.timer);
  });

  it("keeps a settle in memory when the save fails and saves it later", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const { data, db, announced } = yield* setup(running(), { failures: 2 });
          yield* data.keepSettled;
          yield* Effect.sleep(focusMs + 1000);
          const early = (yield* data.snapshot).state;
          const unsaved = yield* db.load;
          yield* Effect.sleep("10 seconds");
          return { early, unsaved, saved: yield* db.load, announced: yield* announced };
        }),
      ),
      focusMs + 15_000,
    );
    expect(Engine.isAwaitingReview(result.early)).toBe(true);
    expect(Option.getOrUndefined(result.unsaved)?.timer).toMatchObject({ _tag: "Running" });
    expect(Option.getOrUndefined(result.saved)?.timer).toEqual(result.early.timer);
    expect(result.announced).toBe(1);
  });

  it("settles an overdue timer before the window's intent and announces once", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const before = running();
          const { data, announced } = yield* setup(before);
          const late = Date.now() + focusMs + 2000;
          const applied = yield* data.apply(envelopeFor(before, "discardReview", null, late), 1);
          yield* Effect.sleep(1);
          return { applied, announced: yield* announced };
        }),
      ),
      10,
    );
    expect(result.applied.senderBehind).toBe(false);
    expect(result.applied.snapshot.state.timer).toMatchObject({ _tag: "Ready" });
    expect(result.applied.snapshot.state.log).toHaveLength(1);
    expect(result.announced).toBe(1);
  });

  it("keeps changes in memory only when storage cannot keep them", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const before = running();
          const { data, db } = yield* setup(before, {
            storage: Storage.cases.Memory.make({ cause: "test" }),
          });
          yield* data.apply(envelopeFor(before, "pause", null, Date.now()), 1);
          return { state: (yield* data.snapshot).state, saved: yield* db.load };
        }),
      ),
    );
    expect(Engine.isPaused(result.state)).toBe(true);
    expect(Option.getOrUndefined(result.saved)?.timer).toMatchObject({ _tag: "Running" });
  });
});

describe("expected timer", () => {
  it("drops an intent aimed at a timer that has moved on", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const before = running();
          const { data } = yield* setup(before);
          const stale = envelopeFor(start, "startFocus", null, Date.now());
          const applied = yield* data.apply(stale, 1);
          return { applied, state: (yield* data.snapshot).state };
        }),
      ),
    );
    expect(result.applied.senderBehind).toBe(true);
    expect(result.applied.snapshot.revision).toBe(0);
    expect(result.state.timer).toMatchObject({ _tag: "Running" });
  });

  it("runs main's own intents only against the timer they saw", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const before = running();
          const { data } = yield* setup(before);
          const paused = yield* data.run("pause", null, expectOf(before));
          const again = yield* data.run("pause", null, expectOf(before));
          return { paused, again, state: (yield* data.snapshot).state };
        }),
      ),
    );
    expect(result.paused).toBe(true);
    expect(result.again).toBe(false);
    expect(Engine.isPaused(result.state)).toBe(true);
  });

  it("pauses focus at the moment the machine went to sleep", async () => {
    const result = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const before = running();
          const { data } = yield* setup(before);
          yield* Effect.sleep("2 seconds");
          const at = Date.now() - 1000;
          yield* data.run("pauseFocus", at, expectOf(before));
          return (yield* data.snapshot).state;
        }),
      ),
      3000,
    );
    expect(Engine.isPaused(result)).toBe(true);
    expect(Engine.elapsed(result, Date.now())).toBe(1000 * Engine.fastSpeed);
  });
});

describe("states that would not load", () => {
  const broken: AppState = {
    ...start,
    tasks: [
      {
        id: TaskId.make("task-1"),
        name: "Plan",
        project: "",
        due: ClockTime.make("17:00"),
        steps: [],
        done: false,
      },
    ],
  };

  for (const [label, storage] of [
    ["writable", Storage.cases.Writable.make({})],
    ["in memory", Storage.cases.Memory.make({ cause: "The database could not open" })],
  ] as const)
    it(`are never published or saved when ${label}`, async () => {
      const result = await run(
        Effect.scoped(
          Effect.gen(function* () {
            const { data, db } = yield* setup(start, { storage });
            const replaced = yield* data.replace(broken);
            return { replaced, saved: yield* db.load };
          }),
        ),
      );
      expect(result.replaced.revision).toBe(0);
      expect(result.replaced.state).toBe(start);
      expect(result.saved).toEqual(Option.some(start));
    });
});
