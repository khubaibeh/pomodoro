import { describe, expect, it } from "vite-plus/test";
import { type AppState, HabitId, initialState } from "../model/model.ts";
import { habitStreak, habitWeek, toggleHabit } from "./habits.ts";

const day = (offset: number, hour = 0, minutes = 0) =>
  new Date(2026, 11, 28 + offset, hour, minutes).getTime();

const now = day(0, 12);

describe("habits", () => {
  it("tracks the week and the streak", () => {
    const id = HabitId.make("read");
    let state: AppState = {
      ...initialState,
      habits: [{ id, name: "Read", done: [] }],
    };
    for (const offset of [-3, -2, -1]) state = toggleHabit(state, id, day(offset, 9));
    const habit = state.habits[0];
    if (!habit) throw new Error("missing habit");
    expect(habitWeek(habit, now)).toEqual([false, false, false, true, true, true, false]);
    expect(habitStreak(habit, now)).toBe(0);
    const done = toggleHabit(state, id, now).habits[0];
    expect(done && habitStreak(done, now)).toBe(4);
  });

  it("counts the streak back from today, so a habit not done today has none", () => {
    const id = HabitId.make("plan");
    const days = [-5, -4, -2, -1];
    const state = days.reduce(
      (current: AppState, offset) => toggleHabit(current, id, day(offset, 9)),
      { ...initialState, habits: [{ id, name: "Plan tomorrow", done: [] }] },
    );
    const habit = state.habits[0];
    if (!habit) throw new Error("missing habit");
    expect(habitWeek(habit, now)).toEqual([false, true, true, false, true, true, false]);
    expect(habitStreak(habit, now)).toBe(0);
    const done = toggleHabit(state, id, now).habits[0];
    expect(done && habitStreak(done, now)).toBe(3);
  });
});
