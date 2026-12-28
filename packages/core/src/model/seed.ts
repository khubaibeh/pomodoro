import { celebrate } from "../companion/companion.ts";
import { dayKey, startOfDay } from "../history/history.ts";
import {
  type AppState,
  type Habit,
  type SessionRecord,
  type SessionStatus,
  type Task,
  ClockTime,
  HabitId,
  initialState,
  minute,
  SessionId,
  StepId,
  TaskId,
} from "./model.ts";

const taskRows = [
  [
    "Edit the interview",
    "Podcast",
    "10:30",
    "Trim the intro",
    "Check the transcript",
    "Balance the levels",
  ],
  ["Write the show notes", "Podcast", "12:00", "Add chapter links", "Credit the guests"],
  ["Sketch the cover", "Studio", "15:30", "Check print size"],
  ["Send the first cut", "Podcast", "17:00"],
  ["Collect references", "Studio", "09:00"],
] as const;

const sessionRows: ReadonlyArray<
  readonly [
    task: number,
    day: number,
    hour: number,
    minutes: number,
    length: number,
    status: SessionStatus,
    stars: number,
    planned: number,
    note: string,
  ]
> = [
  [0, 0, 10, 0, 25, "Completed", 4, 25, "Tightened the intro and removed the false starts."],
  [4, 0, 9, 0, 42, "Manual", 0, 0, "Saved five examples."],
  [2, 0, 8, 15, 13, "Ended early", 0, 25, ""],
  [1, -1, 13, 0, 50, "Completed", 5, 50, "Checked every link."],
  [1, -1, 15, 0, 25, "Completed", 3, 25, ""],
  [2, -2, 11, 0, 25, "Completed", 4, 25, ""],
  [4, -3, 14, 0, 75, "Completed", 5, 25, ""],
  [0, -5, 10, 0, 100, "Completed", 4, 50, ""],
  [3, -6, 16, 0, 35, "Ended early", 2, 50, ""],
  [2, -9, 10, 0, 50, "Completed", 4, 50, ""],
  [0, -12, 9, 0, 75, "Completed", 5, 25, ""],
  [1, -15, 14, 0, 25, "Completed", 3, 25, ""],
  [3, -19, 11, 0, 50, "Completed", 4, 50, ""],
  [2, -24, 10, 0, 100, "Completed", 5, 50, ""],
];

const habitRows = [
  ["Read for 15 minutes", [1, 1, 0, 1, 1, 0, 0]],
  ["Walk at lunch", [1, 0, 1, 1, 0, 1, 1]],
  ["Plan tomorrow", [0, 1, 1, 0, 1, 1, 0]],
] as const;

export const makeSeedState = (now: number, newId: () => string): AppState => {
  const tasks: ReadonlyArray<Task> = taskRows.map(([name, project, due, ...steps], index) => ({
    id: TaskId.make(newId()),
    name,
    project,
    due: ClockTime.make(due),
    steps: steps.map((text, step) => ({
      id: StepId.make(newId()),
      text,
      done: index === 0 && step === 0,
    })),
    done: index === 4,
  }));
  const log: ReadonlyArray<SessionRecord> = sessionRows.map(
    ([task, day, hour, minutes, length, status, stars, planned, note]) => {
      const start = startOfDay(now, day) + (hour * 60 + minutes) * minute;
      return {
        id: SessionId.make(newId()),
        taskId: tasks[task]?.id ?? null,
        start,
        end: start + length * minute,
        ms: length * minute,
        status,
        planned: planned * minute,
        stars,
        note,
        mode: status === "Manual" ? null : "Pomodoro",
        fast: false,
      };
    },
  );
  const habits: ReadonlyArray<Habit> = habitRows.map(([name, days]) => ({
    id: HabitId.make(newId()),
    name,
    done: days.flatMap((done, index) => (done === 1 ? [dayKey(startOfDay(now, index - 6))] : [])),
  }));
  const state: AppState = {
    ...initialState,
    tasks,
    taskId: tasks[0]?.id ?? null,
    log,
    habits,
    round: 1,
    ratings: {
      [dayKey(startOfDay(now, 0))]: 4,
      [dayKey(startOfDay(now, -1))]: 5,
    },
  };
  return celebrate(state);
};
