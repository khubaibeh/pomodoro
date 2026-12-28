import { startOfDay } from "@pomodoro/core/history";
import type { AppState } from "@pomodoro/core/model";
import { makeSeedState } from "@pomodoro/core/seed";
import { Effect } from "effect";
import { randomUUID } from "node:crypto";
import { launch, withProfile } from "../../harness/app.ts";
import { find, press, shows, stateOf, type } from "../../harness/ax.ts";
import { ensure, step } from "../../harness/check.ts";
import { store, storeWhen } from "../../harness/page.ts";

const entryName = "Call with Sam";

const pad = (value: number) => String(value).padStart(2, "0");

const yesterday = () => {
  const day = new Date(startOfDay(Date.now(), -1));
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
};

const at = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return startOfDay(Date.now(), -1) + (hours * 60 + minutes) * 60_000;
};

const entryOf = (state: AppState) => {
  const task = state.tasks.find((item) => item.name === entryName);
  return state.log.find((row) => task !== undefined && row.taskId === task.id);
};

const fillTime = (main: Parameters<typeof type>[0], start: string, end: string) =>
  Effect.gen(function* () {
    yield* type(main, "Task", entryName);
    yield* type(main, "Date", yesterday());
    yield* type(main, "Start", start);
    yield* type(main, "End", end);
  });

const flow = (profile: string) =>
  Effect.gen(function* () {
    const seed = makeSeedState(Date.now(), randomUUID);
    const { main, shot, close } = yield* launch(profile, "history", { seed });

    yield* step(
      "add manual time",
      Effect.gen(function* () {
        yield* press(main, "button", "Time log");
        yield* press(main, "button", "Add time");
        yield* fillTime(main, "06:00", "06:40");
        yield* press(main, "button", "Add to log");
        const added = yield* storeWhen(main, "the manual row is logged", (state) =>
          Boolean(entryOf(state)),
        );
        const row = entryOf(added);
        yield* ensure(row?.status === "Manual", "The row is manual");
        yield* ensure(row?.start === at("06:00") && row.end === at("06:40"), "The span is right");
      }),
    );

    yield* step(
      "an overlapping entry shows an error",
      Effect.gen(function* () {
        const before = (yield* store(main)).log.length;
        yield* press(main, "button", "Add time");
        yield* fillTime(main, "13:10", "13:30");
        yield* press(main, "button", "Add to log");
        yield* shows(main, "Overlaps");
        yield* shot("overlap");
        yield* ensure((yield* store(main)).log.length === before, "Nothing is added");
        yield* press(main, "button", "Cancel");
      }),
    );

    yield* step(
      "edit the record",
      Effect.gen(function* () {
        yield* shows(main, "Yesterday");
        yield* press(main, "button", entryName);
        yield* press(main, "button", "Edit time");
        yield* type(main, "End", "06:50");
        yield* press(main, "button", "Save changes");
        yield* storeWhen(
          main,
          "the record ends later",
          (state) => entryOf(state)?.end === at("06:50"),
        );
      }),
    );

    yield* step(
      "delete the record after the confirm",
      Effect.gen(function* () {
        yield* press(main, "button", entryName);
        yield* press(main, "button", "Delete");
        yield* find(main, "dialog", "Delete this session?");
        yield* shot("delete-confirm");
        yield* press(main, "button", "Delete session");
        yield* storeWhen(main, "the record is gone", (state) => entryOf(state) === undefined);
      }),
    );

    yield* step(
      "switch the day",
      Effect.gen(function* () {
        yield* press(main, "button", "Next day");
        yield* shows(main, "Today: 3 sessions");
        yield* press(main, "button", "Previous day");
        yield* shows(main, "Yesterday: 2 sessions");
      }),
    );

    yield* step(
      "switch reports between day, week and month",
      Effect.gen(function* () {
        yield* press(main, "button", "Reports");
        for (const [period, phrase] of [
          ["Day", "Today:"],
          ["Week", "Last 7 days:"],
          ["Month", "Last 30 days:"],
        ] as const) {
          yield* press(main, "button", period);
          yield* stateOf(main, "button", period, "pressed", "true");
          yield* shows(main, phrase);
        }
        yield* shot("reports-month");
      }),
    );

    yield* step(
      "open projects",
      Effect.gen(function* () {
        yield* press(main, "button", "All sessions by project");
        yield* find(main, "heading", "Projects");
        yield* shows(main, "Last 30 days ·");
        yield* shot("projects");
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const history = withProfile(flow);
