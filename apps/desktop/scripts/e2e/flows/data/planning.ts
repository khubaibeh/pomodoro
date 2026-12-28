import { habitWeek } from "@pomodoro/core/habits";
import { initialState } from "@pomodoro/core/model";
import { Effect } from "effect";
import { launch, withProfile } from "../../harness/app.ts";
import { press, shows, stateOf, submit, type } from "../../harness/ax.ts";
import { ensure, step } from "../../harness/check.ts";
import { store, storeWhen } from "../../harness/page.ts";

const taskName = "Plan the week";

const taskOf = (state: typeof initialState) => state.tasks.find((task) => task.name === taskName);

const flow = (profile: string) =>
  Effect.gen(function* () {
    const { main, shot, close } = yield* launch(profile, "planning", { seed: initialState });

    yield* step(
      "an empty task name shows an error",
      Effect.gen(function* () {
        yield* press(main, "button", "Tasks");
        yield* press(main, "button", "Add task");
        yield* submit(main, "Task");
        yield* shows(main, "Enter a task name.");
        yield* ensure((yield* store(main)).tasks.length === 0, "No task is added");
      }),
    );

    yield* step(
      "add a task with a first step",
      Effect.gen(function* () {
        yield* type(main, "Task", taskName);
        yield* type(main, "First step", "Draft goals");
        yield* submit(main, "Task");
        yield* storeWhen(
          main,
          "the task has its step",
          (state) => taskOf(state)?.steps.length === 1,
        );
      }),
    );

    yield* step(
      "add a second step from the details",
      Effect.gen(function* () {
        yield* press(main, "button", "Add step");
        yield* type(main, "Name", "Book rooms");
        yield* press(main, "button", "Add");
        yield* storeWhen(
          main,
          "the task has two steps",
          (state) => taskOf(state)?.steps.length === 2,
        );
        yield* shot("task");
      }),
    );

    yield* step(
      "tick a step",
      Effect.gen(function* () {
        yield* press(main, "button", "Draft goals");
        yield* stateOf(main, "button", "Draft goals", "pressed", "true");
        yield* storeWhen(main, "the step is done", (state) =>
          Boolean(taskOf(state)?.steps.find((item) => item.text === "Draft goals")?.done),
        );
      }),
    );

    yield* step(
      "complete and reopen the task",
      Effect.gen(function* () {
        yield* press(main, "button", "Mark as done");
        yield* storeWhen(main, "the task is done", (state) => taskOf(state)?.done === true);
        yield* press(main, "button", "Reopen task");
        yield* storeWhen(main, "the task is open", (state) => taskOf(state)?.done === false);
        yield* press(main, "button", `Complete ${taskName}`);
        yield* storeWhen(
          main,
          "the row check completes it",
          (state) => taskOf(state)?.done === true,
        );
        yield* press(main, "button", `Reopen ${taskName}`);
        yield* storeWhen(
          main,
          "the row check reopens it",
          (state) => taskOf(state)?.done === false,
        );
      }),
    );

    yield* step(
      "add and toggle a habit",
      Effect.gen(function* () {
        yield* press(main, "button", "Habits");
        yield* press(main, "button", "Add habit");
        yield* press(main, "button", "Add");
        yield* shows(main, "Enter a name.");
        yield* type(main, "Name", "Stretch");
        yield* press(main, "button", "Add");
        yield* storeWhen(main, "the habit exists", (state) =>
          state.habits.some((habit) => habit.name === "Stretch"),
        );
        yield* press(main, "switch", "Stretch");
        yield* storeWhen(main, "the habit is done today", (state) =>
          state.habits.some(
            (habit) => habit.name === "Stretch" && habitWeek(habit, Date.now())[6] === true,
          ),
        );
        yield* shot("habits");
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const planning = withProfile(flow);
