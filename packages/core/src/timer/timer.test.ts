import { describe, expect, it } from "vite-plus/test";
import { sumMs, sessionsOn } from "../history/history.ts";
import { type AppState, initialState, minute } from "../model/model.ts";
import { displayPhase, phaseLabel } from "./phase.ts";
import {
  type Env,
  addTime,
  canSkip,
  choosePreset,
  discardReview,
  isAwaitingReview,
  nextOnSkip,
  total,
  elapsed,
  endEarly,
  isLong,
  isRunning,
  nextRest,
  pause,
  remaining,
  resume,
  reviewId,
  roundNo,
  saveReview,
  settle,
  skip,
  startBreak,
  startFocus,
} from "./timer.ts";

const t0 = new Date(2026, 11, 28, 9, 0).getTime();

const makeClock = () => {
  let count = 0;
  return (offset: number): Env => ({ now: t0 + offset, newId: () => `id-${++count}` });
};

const withState = (patch: Partial<AppState>): AppState => ({ ...initialState, ...patch });

const updatePresetPlan = (state: AppState, work: number, every = 4): AppState => ({
  ...state,
  presets: [{ ...state.presets[0], work, every }],
});

const withAuto = (state: AppState): AppState => ({
  ...state,
  presets: [{ ...state.presets[0], auto: true }],
});

describe("pause and resume", () => {
  it("never counts paused time, even across the original time-up", () => {
    const at = makeClock();
    let state = startFocus(initialState, at(0));
    state = pause(state, at(10 * minute));
    state = settle(state, at(60 * minute));
    expect(state.log).toHaveLength(0);
    expect(remaining(state, t0 + 60 * minute)).toBe(15 * minute);

    state = resume(state, at(60 * minute));
    state = settle(state, at(75 * minute - 1));
    expect(isRunning(state)).toBe(true);

    state = settle(state, at(80 * minute));
    const [row] = state.log;
    expect(row).toMatchObject({
      status: "Completed",
      start: t0,
      end: t0 + 75 * minute,
      ms: 25 * minute,
      planned: 25 * minute,
    });
    expect(state.timer).toEqual({ _tag: "AwaitingReview", id: row?.id });
    expect(state.round).toBe(1);
  });

  it("adds time to the running target", () => {
    const at = makeClock();
    const state = addTime(startFocus(initialState, at(0)), 5);
    expect(remaining(state, t0 + 25 * minute)).toBe(5 * minute);
    expect(settle(state, at(29 * minute)).log).toHaveLength(0);
    expect(settle(state, at(30 * minute)).log[0]?.ms).toBe(30 * minute);
  });
});

describe("ending a session", () => {
  it("records actual and planned time when ended early", () => {
    const at = makeClock();
    const state = endEarly(startFocus(initialState, at(0)), at(10 * minute));
    expect(state.log[0]).toMatchObject({
      status: "Ended early",
      ms: 10 * minute,
      planned: 25 * minute,
      end: t0 + 10 * minute,
    });
    expect(state.round).toBe(0);
    expect(reviewId(state)).toBe(state.log[0]?.id);
  });

  it("saves the review stars and note", () => {
    const at = makeClock();
    const ended = endEarly(startFocus(initialState, at(0)), at(10 * minute));
    const state = saveReview(ended, 4, "  Got the intro done ");
    expect(state.timer).toMatchObject({ _tag: "Ready" });
    expect(state.log[0]).toMatchObject({ stars: 4, note: "Got the intro done" });
  });

  it("skips a focus into a break without counting it", () => {
    const at = makeClock();
    const state = skip(startFocus(initialState, at(0)), at(5 * minute));
    expect(state.log[0]?.status).toBe("Skipped");
    expect(state.timer).toMatchObject({ _tag: "Running", phase: "Break", target: 5 * minute });
    expect(sumMs(sessionsOn(state.log, t0, 0))).toBe(0);
  });

  it("raises the break-over notice only when a break runs out", () => {
    const at = makeClock();
    const skipped = skip(startBreak(initialState, at(0)), at(minute));
    expect(skipped.timer).toMatchObject({ _tag: "Ready" });
    const done = settle(startBreak(initialState, at(0)), at(5 * minute));
    expect(done.timer).toMatchObject({ _tag: "BreakOver" });
    expect(done.log).toHaveLength(0);
  });
});

describe("rounds", () => {
  it("gives a long break after every N completed rounds", () => {
    const at = makeClock();
    let state = initialState;
    let clock = 0;
    const rests: Array<number> = [];
    const longs: Array<boolean> = [];
    for (let round = 0; round < 5; round++) {
      expect(roundNo(state)).toBe((round % 4) + 1);
      state = startFocus(state, at(clock));
      clock += 25 * minute;
      state = discardReview(settle(state, at(clock)));
      rests.push(nextRest(state));
      state = startBreak(state, at(clock));
      longs.push(isLong(state));
      clock += nextRest(state) * minute;
      state = settle(state, at(clock));
    }
    expect(rests).toEqual([5, 5, 5, 15, 5]);
    expect(longs).toEqual([false, false, false, true, false]);
    expect(state.round).toBe(5);
  });

  it("chains focus and breaks with auto-start and catches up after a gap", () => {
    const at = makeClock();
    const state = settle(startFocus(withAuto(initialState), at(0)), at(70 * minute));
    expect(state.log.map((row) => [row.start, row.end, row.status])).toEqual([
      [t0 + 30 * minute, t0 + 55 * minute, "Completed"],
      [t0, t0 + 25 * minute, "Completed"],
    ]);
    expect(state.round).toBe(2);
    expect(state.timer).toMatchObject({
      _tag: "Running",
      phase: "Focus",
      startedAt: t0 + 60 * minute,
    });
    expect(elapsed(state, t0 + 70 * minute)).toBe(10 * minute);
  });
});

describe("modes", () => {
  it("counts up in Flow mode and completes only when finished", () => {
    const at = makeClock();
    let state = startFocus(withState({ mode: "Flow" }), at(0));
    state = settle(state, at(3 * 60 * minute));
    expect(isRunning(state)).toBe(true);
    expect(elapsed(state, t0 + 3 * 60 * minute)).toBe(3 * 60 * minute);

    state = endEarly(state, at(3 * 60 * minute));
    expect(state.log[0]).toMatchObject({
      status: "Completed",
      ms: 3 * 60 * minute,
      planned: 0,
      mode: "Flow",
    });
    expect(state.round).toBe(0);
  });

  it("runs sixty times faster in fast mode", () => {
    const at = makeClock();
    const fast = withState({ settings: { ...initialState.settings, fast: true } });
    const state = settle(startFocus(fast, at(0)), at(25_000));
    expect(state.log[0]).toMatchObject({ ms: 25 * minute, end: t0 + 25_000, fast: true });
  });
});

describe("the plan of a session", () => {
  it("keeps the plan it started with when the preset changes", () => {
    const at = makeClock();
    const [, deep] = initialState.presets;
    let state = startFocus(initialState, at(0));
    state = deep ? choosePreset(state, deep.id) : state;
    expect(state.presetId).toBe(initialState.presetId);
    state = updatePresetPlan(state, 50);
    expect(total(state)).toBe(25 * minute);
    state = settle(state, at(25 * minute));
    expect(state.log[0]?.ms).toBe(25 * minute);
  });

  it("does not reset the round when the same preset is chosen", () => {
    const state = withState({ round: 3 });
    expect(choosePreset(state, state.presetId)).toBe(state);
    const other = initialState.presets.at(-1)?.id ?? state.presetId;
    expect(choosePreset(state, other).round).toBe(0);
  });

  it("uses the plan of the running break for the long-break check", () => {
    const at = makeClock();
    const state = startBreak(withState({ round: 4 }), at(0));
    expect(isLong(state)).toBe(true);
    expect(isLong(updatePresetPlan(state, 25, 6))).toBe(true);
  });
});

describe("skipping", () => {
  it("allows skipping a focus only in modes with rounds", () => {
    const at = makeClock();
    const stopwatch = startFocus(withState({ mode: "Stopwatch" }), at(0));
    expect(canSkip(stopwatch)).toBe(false);
    expect(nextOnSkip(stopwatch)).toBeUndefined();
    expect(skip(stopwatch, at(minute))).toBe(stopwatch);
    const pomodoro = startFocus(initialState, at(0));
    expect(nextOnSkip(pomodoro)).toBe("Break");
  });

  it("allows skipping any break", () => {
    const at = makeClock();
    const rest = startBreak(withState({ mode: "Countdown" }), at(0));
    expect(nextOnSkip(rest)).toBe("Ready");
    expect(skip(rest, at(minute)).timer).toMatchObject({ _tag: "Ready" });
  });
});

describe("waiting for a review", () => {
  it("only starts a new focus once the review is saved or discarded", () => {
    const at = makeClock();
    const ended = endEarly(startFocus(initialState, at(0)), at(minute));
    expect(isAwaitingReview(ended)).toBe(true);
    expect(startFocus(ended, at(2 * minute))).toBe(ended);
    expect(startBreak(ended, at(2 * minute))).toBe(ended);
    const discarded = discardReview(ended);
    expect(discarded.timer).toMatchObject({ _tag: "Ready" });
    expect(discarded.log).toEqual(ended.log);
    expect(isRunning(startFocus(discarded, at(2 * minute)))).toBe(true);
  });
});

describe("past the target", () => {
  it("never pauses with more time than the target", () => {
    const at = makeClock();
    const state = pause(startFocus(initialState, at(0)), at(30 * minute));
    expect(state.timer).toMatchObject({ _tag: "Paused", banked: 25 * minute });
  });
});

describe("display phase", () => {
  it("names every state once", () => {
    const at = makeClock();
    const focus = startFocus(initialState, at(0));
    const labels = [
      initialState,
      focus,
      pause(focus, at(minute)),
      startFocus(withState({ mode: "Stopwatch" }), at(0)),
      startFocus(withState({ mode: "Flow" }), at(0)),
      startBreak(initialState, at(0)),
      startBreak(withState({ round: 4 }), at(0)),
      endEarly(focus, at(minute)),
      settle(startBreak(initialState, at(0)), at(5 * minute)),
    ].map((state) => phaseLabel(displayPhase(state)));
    expect(labels).toEqual([
      "Ready",
      "Focusing",
      "Paused",
      "Stopwatch",
      "Flow",
      "Short break",
      "Long break",
      "Session complete",
      "Break over",
    ]);
    expect(displayPhase(pause(focus, at(minute)))).toEqual({
      _tag: "Paused",
      of: { _tag: "Focusing" },
    });
  });
});
