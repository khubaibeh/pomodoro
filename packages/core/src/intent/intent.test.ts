import { describe, expect, it } from "vite-plus/test";
import { type AppState, initialState } from "../model/model.ts";
import { type Envelope, type IntentName, replay } from "./intent.ts";

const at = new Date(2026, 11, 28, 9).getTime();

const envelope = (name: IntentName, input: unknown): Envelope => ({
  name,
  input,
  now: at,
  ids: [],
  revision: 0,
});

const run = (state: AppState, name: IntentName, input: unknown) =>
  replay(state, envelope(name, input), "main", () => "unused");

describe("intents", () => {
  it("keeps the same state when an intent changes nothing", () => {
    const state = run(initialState, "setMode", "Flow");
    expect(run(state, "setMode", "Flow")).toBe(state);
    expect(run(state, "dismissNotice", null)).toBe(state);
    expect(run(state, "celebrate", null)).toBe(state);
    expect(run(state, "chooseTask", null)).toBe(state);
    expect(run(state, "choosePet", state.settings.pet)).toBe(state);
    expect(run(state, "updateSettings", { dark: state.settings.dark })).toBe(state);
  });

  it("returns a new state when an intent changes something", () => {
    const state = run(initialState, "setMode", "Flow");
    expect(run(state, "setMode", "Pomodoro")).not.toBe(state);
    expect(run(state, "choosePet", state.settings.pet === "moss" ? "pip" : "moss")).not.toBe(state);
  });
});
