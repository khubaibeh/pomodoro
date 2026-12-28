import { describe, expect, it } from "vite-plus/test";
import { Effect, Option } from "effect";
import {
  type AppState,
  TaskId,
  initialState,
  latestMoment,
  minute,
  parseAppState,
} from "../model/model.ts";
import {
  type Expect,
  type IntentName,
  decodeEnvelope,
  expectOf,
  replay,
  runIntent,
} from "./intent.ts";

const at = new Date(2026, 11, 28, 9).getTime();

const send = (
  state: AppState,
  name: IntentName,
  input: unknown,
  options: {
    readonly now?: number;
    readonly expect?: Expect | null;
    readonly ids?: ReadonlyArray<string>;
  } = {},
) =>
  replay(
    state,
    {
      name,
      input,
      expect: options.expect === undefined ? expectOf(state) : options.expect,
      now: options.now ?? at,
      ids: options.ids ?? [],
      revision: 0,
    },
    () => "fresh",
  );

const run = (state: AppState, name: IntentName, input: unknown) => send(state, name, input).state;

describe("intents", () => {
  it("keeps the same state when an intent changes nothing", () => {
    const state = run(initialState, "setMode", "Flow");
    expect(run(state, "setMode", "Flow")).toBe(state);
    expect(run(state, "dismissNotice", null)).toBe(state);
    expect(run(state, "celebrate", null)).toBe(state);
    expect(run(state, "chooseTask", null)).toBe(state);
    expect(run(state, "choosePet", state.settings.pet)).toBe(state);
    expect(run(state, "updateSettings", { dark: state.settings.dark })).toBe(state);
    expect(run(state, "choosePreset", state.presetId)).toBe(state);
  });

  it("returns a new state when an intent changes something", () => {
    const state = run(initialState, "setMode", "Flow");
    expect(run(state, "setMode", "Pomodoro")).not.toBe(state);
    expect(run(state, "choosePet", state.settings.pet === "moss" ? "pip" : "moss")).not.toBe(state);
  });
});

describe("expected timer", () => {
  it("rejects a timer intent made against another timer", () => {
    const running = run(initialState, "startFocus", null);
    const stale = expectOf(initialState);
    const replayed = send(running, "pause", null, { expect: stale });
    expect(replayed.accepted).toBe(false);
    expect(replayed.state).toBe(running);
  });

  it("rejects a timer intent with no expectation", () => {
    const running = run(initialState, "startFocus", null);
    expect(send(running, "pause", null, { expect: null }).accepted).toBe(false);
  });

  it("accepts an intent that names the current timer", () => {
    const running = run(initialState, "startFocus", null);
    const replayed = send(running, "pause", null, { now: at + minute });
    expect(replayed.accepted).toBe(true);
    expect(replayed.state.timer).toMatchObject({ _tag: "Paused" });
  });

  it("does not need an expectation for other intents", () => {
    expect(send(initialState, "setMode", "Flow", { expect: null }).accepted).toBe(true);
  });
});

describe("overdue timers", () => {
  it("settles a due timer before the intent, so a late pause cannot pause it", () => {
    const running = run(initialState, "startFocus", null);
    const late = at + 25 * minute + 500;
    const replayed = send(running, "pause", null, { now: late });
    expect(replayed.accepted).toBe(false);
    expect(replayed.settled.timer).toMatchObject({ _tag: "AwaitingReview" });
    expect(replayed.state.log[0]).toMatchObject({ status: "Completed", ms: 25 * minute });
  });

  it("settles in the renderer the same way", () => {
    const running = run(initialState, "startFocus", null);
    const ran = runIntent(running, "endEarly", null, {
      now: at + 26 * minute,
      newId: () => "local",
    });
    expect(ran.settled.timer).toMatchObject({ _tag: "AwaitingReview" });
    expect(ran.next).toBe(ran.settled);
    expect(ran.next.log[0]?.status).toBe("Completed");
  });

  it("pauses at the time the system went to sleep", () => {
    const running = run(initialState, "startFocus", null);
    const slept = at + 10 * minute;
    const replayed = send(running, "pauseFocus", slept, { now: at + 40 * minute });
    expect(replayed.state.timer).toMatchObject({ _tag: "Paused", banked: 10 * minute });
  });
});

describe("pending review", () => {
  it("starts a focus only after the review is discarded", () => {
    const running = run(initialState, "startFocus", null);
    const ended = run(running, "endEarly", null);
    expect(run(ended, "startFocus", null)).toBe(ended);
    const discarded = run(ended, "discardReview", null);
    expect(discarded.timer).toMatchObject({ _tag: "Ready" });
    expect(run(discarded, "startFocus", null).timer).toMatchObject({ _tag: "Running" });
  });
});

const loads = (state: AppState) => Option.isSome(parseAppState(state));

const reviewing = () => run(run(initialState, "startFocus", null), "endEarly", null);

const draft = { name: "Plan", project: "", due: "17:00", step: "First" };

describe("states that would not load", () => {
  it("clips a long review note so it stays trimmed", () => {
    for (const note of [`${"a".repeat(1999)} b`, `${"a".repeat(1999)}\u{1F600}`]) {
      const saved = run(reviewing(), "saveReview", { stars: 4, note });
      expect(saved.log[0]?.note).toBe("a".repeat(1999));
      expect(loads(saved)).toBe(true);
    }
  });

  it("clips a long note on a logged session", () => {
    const state = reviewing();
    const id = state.log[0]?.id;
    const saved = run(state, "setRecordDetails", { id, stars: 0, note: `${"b".repeat(1999)}\nc` });
    expect(saved.log[0]?.note).toBe("b".repeat(1999));
    expect(loads(saved)).toBe(true);
  });

  it("refuses manual time before 1970", () => {
    const entry = { taskName: "Old", date: "0100-01-01", start: "09:00", end: "10:00", note: "" };
    const replayed = send(initialState, "addManualTime", entry);
    expect(replayed.state).toBe(initialState);
  });

  it("refuses break and extra minutes outside 1 to 180", () => {
    expect(send(initialState, "startBreak", 1e306).accepted).toBe(false);
    expect(send(initialState, "startBreak", 0.5).accepted).toBe(false);
    const running = run(initialState, "startFocus", null);
    expect(send(running, "addTime", 1e306).accepted).toBe(false);
    expect(send(running, "addTime", -5).accepted).toBe(false);
    expect(loads(run(running, "addTime", 5))).toBe(true);
  });

  it("refuses to rate a day that has no calendar date", () => {
    expect(send(initialState, "rateDay", { offset: 1e9, rating: 4 }).accepted).toBe(false);
    expect(send(initialState, "rateDay", { offset: 1, rating: 4 }).accepted).toBe(false);
    expect(loads(run(initialState, "rateDay", { offset: -2, rating: 4 }))).toBe(true);
  });

  it("does not reuse an id that is empty or already taken", () => {
    const first = send(initialState, "addTask", draft, { ids: ["task-a", "step-a"] }).state;
    expect(first.tasks.map((task) => task.id)).toEqual(["task-a"]);
    const again = send(first, "addTask", draft, { ids: ["task-a", ""] }).state;
    expect(again.tasks.map((task) => task.id)).toEqual(["task-a", "fresh"]);
    expect(loads(again)).toBe(true);
  });
});

describe("app state rules", () => {
  const twoTasks = send(initialState, "addTask", draft, { ids: ["task-a", "step-a"] }).state;

  it("accepts a state that keeps every rule", () => {
    expect(loads(twoTasks)).toBe(true);
  });

  it("rejects repeated ids", () => {
    const [task] = twoTasks.tasks;
    if (task === undefined) throw new Error("expected a task");
    expect(loads({ ...twoTasks, tasks: [task, task] })).toBe(false);
  });

  it("rejects a current task that does not exist", () => {
    expect(loads({ ...twoTasks, taskId: TaskId.make("missing") })).toBe(false);
  });

  it("rejects a review of a session that is not logged", () => {
    expect(loads({ ...reviewing(), log: [] })).toBe(false);
  });
});

const envelopeAt = (now: number) => ({
  name: "toggleHabit",
  input: "habit",
  expect: null,
  now,
  ids: [],
  revision: 0,
});

describe("the time an intent was made", () => {
  it("refuses a time past the last day the calendar helpers can name", async () => {
    const refused = await Effect.runPromise(
      Effect.forEach([latestMoment + 1, 1e300, -1], (now) =>
        Effect.flip(decodeEnvelope(envelopeAt(now))),
      ),
    );
    expect(refused).toMatchObject([
      { _tag: "EnvelopeRefused" },
      { _tag: "EnvelopeRefused" },
      { _tag: "EnvelopeRefused" },
    ]);
  });

  it("accepts the last moment and can still name its day", async () => {
    const habit = send(initialState, "addHabit", "Read", { ids: ["habit"] }).state;
    const envelope = await Effect.runPromise(decodeEnvelope(envelopeAt(latestMoment)));
    const replayed = replay(habit, envelope, () => "fresh");
    expect(replayed.state.habits[0]?.done).toHaveLength(1);
    expect(loads(replayed.state)).toBe(true);
  });
});
