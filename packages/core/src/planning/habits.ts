import { Option, Result } from "effect";
import { type AppState, type Habit, HabitId, Name } from "../model/model.ts";
import { type FieldError, dayKey, startOfDay } from "../history/history.ts";
import type { Env } from "../timer/timer.ts";

export const addHabit = (state: AppState, env: Env, name: string) => {
  const parsed = Name.makeOption(name.trim());
  if (Option.isNone(parsed))
    return Result.fail<FieldError<"name">>({ field: "name", message: "Enter a name." });
  const habit: Habit = { id: HabitId.make(env.newId()), name: parsed.value, done: [] };
  return Result.succeed({ id: habit.id, state: { ...state, habits: [...state.habits, habit] } });
};

export const deleteHabit = (state: AppState, id: HabitId): AppState => ({
  ...state,
  habits: state.habits.filter((habit) => habit.id !== id),
});

export const toggleHabit = (state: AppState, id: HabitId, now: number): AppState => {
  const today = dayKey(now);
  return {
    ...state,
    habits: state.habits.map((habit) =>
      habit.id !== id
        ? habit
        : {
            ...habit,
            done: habit.done.includes(today)
              ? habit.done.filter((day) => day !== today)
              : [...habit.done, today],
          },
    ),
  };
};

export const isHabitDone = (habit: Habit, now: number, offset = 0): boolean =>
  habit.done.includes(dayKey(startOfDay(now, offset)));

export const habitWeek = (habit: Habit, now: number): ReadonlyArray<boolean> =>
  Array.from({ length: 7 }, (_, index) => isHabitDone(habit, now, index - 6));

export const habitStreak = (habit: Habit, now: number): number => {
  let streak = 0;
  while (isHabitDone(habit, now, -streak)) streak++;
  return streak;
};
