import { describe, expect, it } from "vite-plus/test";
import { type AppState, initialState, minute } from "../model/model.ts";
import { type Expect, type IntentName, expectOf, replay, runIntent } from "./intent.ts";

const at = new Date(2026, 11, 28, 9).getTime();

const send = (
  state: AppState,
  name: IntentName,
  input: unknown,
  options: { readonly now?: number; readonly expect?: Expect | null } = {},
) =>
  replay(
    state,
    {
      name,
      input,
      expect: options.expect === undefined ? expectOf(state) : options.expect,
      now: options.now ?? at,
      ids: [],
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
