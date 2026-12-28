import { Result } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { earnedPoints } from "../companion/companion.ts";
import {
  type TimeEntry,
  addManualTime,
  dayTotals,
  editRecord,
  periodStats,
  projectTotals,
  setRecordDetails,
} from "./history.ts";
import {
  type AppState,
  type SessionRecord,
  ClockTime,
  initialState,
  minute,
  SessionId,
  TaskId,
} from "../model/model.ts";
import { type Env, startFocus } from "../timer/timer.ts";

const day = (offset: number, hour = 0, minutes = 0) =>
  new Date(2026, 11, 28 + offset, hour, minutes).getTime();

const now = day(0, 12);

let count = 0;

const newId = () => `id-${++count}`;

const env: Env = { now, newId };

const podcast = TaskId.make("podcast");

const row = (patch: Partial<SessionRecord>): SessionRecord => ({
  id: SessionId.make(newId()),
  taskId: podcast,
  start: day(0, 10),
  end: day(0, 10, 25),
  ms: 25 * minute,
  status: "Completed",
  planned: 25 * minute,
  stars: 0,
  note: "",
  mode: "Pomodoro",
  fast: false,
  ...patch,
});

const withLog = (log: ReadonlyArray<SessionRecord>): AppState => ({
  ...initialState,
  tasks: [
    {
      id: podcast,
      name: "Edit the interview",
      project: "Podcast",
      due: ClockTime.make("10:30"),
      steps: [],
      done: true,
    },
  ],
  log,
});

const entry = (patch: Partial<TimeEntry>): TimeEntry => ({
  taskName: "Write the show notes",
  date: "2026-12-28",
  start: "10:15",
  end: "10:45",
  note: "",
  ...patch,
});

describe("manual time", () => {
  const state = withLog([row({})]);

  it("rejects time that overlaps a logged session", () => {
    const result = addManualTime(state, env, entry({}));
    expect(Result.isFailure(result) && result.failure).toEqual({
      field: "start",
      message: "Overlaps Edit the interview, 10:00 – 10:25.",
    });
  });

  it("accepts time that only touches a logged session and creates the task", () => {
    const result = addManualTime(state, env, entry({ start: "10:25", end: "10:45" }));
    if (Result.isFailure(result)) throw new Error(result.failure.message);
    const { state: next, id } = result.success;
    const added = next.log.find((item) => item.id === id);
    expect(added).toMatchObject({ status: "Manual", ms: 20 * minute, start: day(0, 10, 25) });
    expect(next.tasks.map((task) => task.name)).toContain("Write the show notes");
    expect(next.log.map((item) => item.start)).toEqual([day(0, 10, 25), day(0, 10)]);
  });

  it("ignores skipped sessions and the record being edited", () => {
    const skipped = withLog([row({ status: "Skipped" })]);
    expect(Result.isSuccess(addManualTime(skipped, env, entry({})))).toBe(true);
    const original = state.log[0];
    if (!original) throw new Error("missing row");
    const edited = editRecord(state, env, original.id, entry({ taskName: "Edit the interview" }));
    expect(Result.isSuccess(edited)).toBe(true);
  });

  it("rejects time overlapping the running session or the future", () => {
    const running = startFocus(withLog([]), { ...env, now: day(0, 10, 30) });
    expect(Result.isFailure(addManualTime(running, env, entry({})))).toBe(true);
    const future = addManualTime(withLog([]), env, entry({ start: "11:30", end: "12:30" }));
    expect(Result.isFailure(future) && future.failure.field).toBe("end");
  });

  it("wraps an end before the start into the next day", () => {
    const late = { ...env, now: day(1, 12) };
    const result = addManualTime(withLog([]), late, entry({ start: "23:30", end: "00:15" }));
    expect(Result.isSuccess(result) && result.success.state.log[0]?.ms).toBe(45 * minute);
  });
});

describe("totals", () => {
  const state = withLog([
    row({ start: day(0, 10), ms: 25 * minute, stars: 4 }),
    row({ start: day(0, 8), ms: 13 * minute, status: "Ended early" }),
    row({ start: day(-1, 9), ms: 42 * minute, status: "Manual", taskId: null }),
    row({ start: day(-2, 9), ms: 50 * minute, status: "Skipped" }),
    row({ start: day(-10, 9), ms: 60 * minute, stars: 2 }),
  ]);

  it("sums each day and skips skipped sessions", () => {
    expect(dayTotals(state.log, now, 3).map((total) => total.ms)).toEqual([
      0,
      42 * minute,
      38 * minute,
    ]);
  });

  it("reports week stats", () => {
    expect(periodStats(state, now, "Week")).toEqual({
      focusMs: 80 * minute,
      completed: 1,
      averageRating: 4,
      bestDayMs: 42 * minute,
      averageSessionMs: (80 * minute) / 3,
    });
  });

  it("groups time by project", () => {
    expect(projectTotals(state, state.log).map(({ project, ms }) => ({ project, ms }))).toEqual([
      { project: "Podcast", ms: 98 * minute },
      { project: "No task", ms: 42 * minute },
    ]);
  });

  it("earns a point per focus minute and five per finished task", () => {
    expect(earnedPoints(state)).toBe(25 + 13 + 60 + 5);
  });

  it("keeps the same state when the rating and note do not change", () => {
    const session = row({ stars: 4, note: "Done" });
    const single: AppState = { ...initialState, log: [session] };
    expect(setRecordDetails(single, session.id, { stars: 4, note: " Done " })).toBe(single);
    expect(setRecordDetails(single, session.id, { stars: 5, note: "Done" }).log[0]?.stars).toBe(5);
  });
});
