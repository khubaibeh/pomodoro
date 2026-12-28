import { Option, Result } from "effect";
import {
  type AppState,
  type Rating,
  type SessionRecord,
  type Task,
  ClockTime,
  DayKey,
  clipNote,
  minute,
  Name,
  readyTimer,
  SessionId,
  TaskId,
} from "../model/model.ts";
import { type Env, activeTimer, clampStars, reviewId } from "../timer/timer.ts";

export interface FieldError<Field extends string> {
  readonly field: Field;
  readonly message: string;
}

export type Period = "Day" | "Week" | "Month";

export interface DayTotal {
  readonly day: number;
  readonly ms: number;
  readonly sessions: ReadonlyArray<SessionRecord>;
}

export interface ProjectTotal {
  readonly project: string;
  readonly ms: number;
  readonly sessions: ReadonlyArray<SessionRecord>;
}

export interface PeriodStats {
  readonly focusMs: number;
  readonly completed: number;
  readonly averageRating: number | undefined;
  readonly bestDayMs: number;
  readonly averageSessionMs: number;
}

export interface TimeEntry {
  readonly taskName: string;
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly note: string;
}

export type TimeEntryField = "name" | "date" | "start" | "end";

const pad = (value: number): string => String(value).padStart(2, "0");

export const startOfDay = (at: number, offset = 0): number => {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset).getTime();
};

export const dayKey = (at: number): DayKey => {
  const date = new Date(at);
  return DayKey.make(`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`);
};

export const clockTime = (at: number): ClockTime => {
  const date = new Date(at);
  return ClockTime.make(`${pad(date.getHours())}:${pad(date.getMinutes())}`);
};

export const periodDays: Record<Period, number> = { Day: 1, Week: 7, Month: 30 };

export const counted = (log: ReadonlyArray<SessionRecord>): ReadonlyArray<SessionRecord> =>
  log.filter((row) => row.status !== "Skipped");

export const sumMs = (rows: ReadonlyArray<SessionRecord>): number =>
  rows.reduce((acc, row) => acc + row.ms, 0);

export const sessionsOn = (
  log: ReadonlyArray<SessionRecord>,
  now: number,
  offset: number,
): ReadonlyArray<SessionRecord> => {
  const from = startOfDay(now, offset);
  const to = startOfDay(now, offset + 1);
  return counted(log).filter((row) => row.start >= from && row.start < to);
};

export const dayTotals = (
  log: ReadonlyArray<SessionRecord>,
  now: number,
  days: number,
): ReadonlyArray<DayTotal> =>
  Array.from({ length: days }, (_, index) => {
    const offset = index - days + 1;
    const sessions = sessionsOn(log, now, offset);
    return { day: startOfDay(now, offset), ms: sumMs(sessions), sessions };
  });

export const todayMs = (state: AppState, now: number): number =>
  sumMs(sessionsOn(state.log, now, 0));

export const goalProgress = (state: AppState, now: number): number =>
  Math.min(1, todayMs(state, now) / (state.settings.goal * minute));

export const averageRating = (rows: ReadonlyArray<SessionRecord>): number | undefined => {
  const rated = rows.filter((row) => row.stars > 0);
  return rated.length === 0
    ? undefined
    : Math.round((rated.reduce((acc, row) => acc + row.stars, 0) / rated.length) * 10) / 10;
};

export const periodStats = (state: AppState, now: number, period: Period): PeriodStats => {
  const totals = dayTotals(state.log, now, periodDays[period]);
  const rows = totals.flatMap((day) => day.sessions);
  return {
    focusMs: sumMs(rows),
    completed: rows.filter((row) => row.status === "Completed").length,
    averageRating: averageRating(rows),
    bestDayMs: totals.reduce((best, day) => Math.max(best, day.ms), 0),
    averageSessionMs: rows.length === 0 ? 0 : sumMs(rows) / rows.length,
  };
};

export const noProject = "No task";

export const projectTotals = (
  state: AppState,
  rows: ReadonlyArray<SessionRecord>,
): ReadonlyArray<ProjectTotal> => {
  const projectOf = new Map(state.tasks.map((task) => [task.id, task.project]));
  const groups = new Map<string, Array<SessionRecord>>(
    state.tasks.map((task) => [task.project, []]),
  );
  for (const row of counted(rows)) {
    const project = (row.taskId && projectOf.get(row.taskId)) || noProject;
    groups.set(project, [...(groups.get(project) ?? []), row]);
  }
  return [...groups]
    .filter(([project, sessions]) => project !== noProject || sessions.length > 0)
    .map(([project, sessions]) => ({ project, ms: sumMs(sessions), sessions }));
};

export const taskMs = (state: AppState, taskId: TaskId): number =>
  sumMs(counted(state.log).filter((row) => row.taskId === taskId));

export const findOverlap = (
  log: ReadonlyArray<SessionRecord>,
  span: { readonly start: number; readonly end: number },
  except?: SessionId,
): SessionRecord | undefined =>
  counted(log).find((row) => row.id !== except && row.start < span.end && row.end > span.start);

const clockPattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

const at = (date: RegExpExecArray, clock: RegExpExecArray): number =>
  new Date(
    Number(date[1]),
    Number(date[2]) - 1,
    Number(date[3]),
    Number(clock[1]),
    Number(clock[2]),
  ).getTime();

const fail = (field: TimeEntryField, message: string) =>
  Result.fail<FieldError<TimeEntryField>>({ field, message });

const parseSpan = (
  state: AppState,
  env: Env,
  entry: TimeEntry,
  except?: SessionId,
): Result.Result<{ start: number; end: number }, FieldError<TimeEntryField>> => {
  const date = datePattern.exec(entry.date);
  if (!date) return fail("date", "Use the format 2026-12-28.");
  const from = clockPattern.exec(entry.start);
  if (!from) return fail("start", "Use 24-hour time, like 09:30.");
  const to = clockPattern.exec(entry.end);
  if (!to) return fail("end", "Use 24-hour time, like 10:15.");
  const start = at(date, from);
  if (start < 0) return fail("date", "Pick a date after 1970.");
  const sameDayEnd = at(date, to);
  if (start === sameDayEnd) return fail("end", "End must differ from start.");
  const end =
    sameDayEnd < start
      ? new Date(new Date(sameDayEnd).setDate(new Date(sameDayEnd).getDate() + 1)).getTime()
      : sameDayEnd;
  if (end > env.now) return fail("end", "Pick a time in the past.");
  const clash = findOverlap(state.log, { start, end }, except);
  if (clash) {
    const name = state.tasks.find((task) => task.id === clash.taskId)?.name ?? noProject;
    return fail("start", `Overlaps ${name}, ${clockTime(clash.start)} – ${clockTime(clash.end)}.`);
  }
  const timer = activeTimer(state);
  if (timer && end > timer.startedAt) return fail("end", "Overlaps the running session.");
  return Result.succeed({ start, end });
};

const resolveTask = (
  state: AppState,
  env: Env,
  name: Name,
  due: ClockTime,
): { readonly state: AppState; readonly task: Task } => {
  const found = state.tasks.find((task) => task.name === name);
  if (found) return { state, task: found };
  const task: Task = {
    id: TaskId.make(env.newId()),
    name,
    project: "Personal",
    due,
    steps: [],
    done: false,
  };
  return { state: { ...state, tasks: [...state.tasks, task] }, task };
};

const sortLog = (log: ReadonlyArray<SessionRecord>): ReadonlyArray<SessionRecord> =>
  log.toSorted((left, right) => right.start - left.start);

const saveEntry = (
  state: AppState,
  env: Env,
  entry: TimeEntry,
  existing: SessionRecord | undefined,
): Result.Result<{ state: AppState; id: SessionId }, FieldError<TimeEntryField>> => {
  const name = Name.makeOption(entry.taskName.trim());
  if (Option.isNone(name)) return fail("name", "Enter a name.");
  return Result.map(parseSpan(state, env, entry, existing?.id), (span) => {
    const resolved = resolveTask(state, env, name.value, ClockTime.make(entry.start));
    const row: SessionRecord = {
      id: existing?.id ?? SessionId.make(env.newId()),
      taskId: resolved.task.id,
      start: span.start,
      end: span.end,
      ms: span.end - span.start,
      status: existing?.status ?? "Manual",
      planned: existing?.planned ?? 0,
      stars: existing?.stars ?? 0,
      note: clipNote(entry.note),
      mode: existing?.mode ?? null,
      fast: existing?.fast ?? false,
    };
    const log = existing
      ? resolved.state.log.map((item) => (item.id === row.id ? row : item))
      : [...resolved.state.log, row];
    return { state: { ...resolved.state, log: sortLog(log) }, id: row.id };
  });
};

export const addManualTime = (state: AppState, env: Env, entry: TimeEntry) =>
  saveEntry(state, env, entry, undefined);

export const editRecord = (state: AppState, env: Env, id: SessionId, entry: TimeEntry) =>
  saveEntry(
    state,
    env,
    entry,
    state.log.find((row) => row.id === id),
  );

export const setRecordDetails = (
  state: AppState,
  id: SessionId,
  details: { readonly stars: number; readonly note: string },
): AppState => {
  const stars = clampStars(details.stars);
  const note = clipNote(details.note);
  const same = state.log.some((row) => row.id === id && row.stars === stars && row.note === note);
  return same
    ? state
    : {
        ...state,
        log: state.log.map((row) => (row.id === id ? { ...row, stars, note } : row)),
      };
};

export const deleteRecord = (state: AppState, id: SessionId): AppState =>
  state.log.some((row) => row.id === id)
    ? {
        ...state,
        log: state.log.filter((row) => row.id !== id),
        timer: reviewId(state) === id ? readyTimer : state.timer,
      }
    : state;

export const dailyRating = (state: AppState, now: number, offset = 0): Rating | undefined =>
  state.ratings[dayKey(startOfDay(now, offset))];

export const rateDay = (state: AppState, now: number, offset: number, rating: Rating): AppState => {
  const key = dayKey(startOfDay(now, offset));
  const { [key]: current, ...rest } = state.ratings;
  return { ...state, ratings: current === rating ? rest : { ...rest, [key]: rating } };
};

const csvCell = (value: string | number): string =>
  `"${String(value)
    .replace(/^[=+@-]/, "'$&")
    .replaceAll('"', '""')}"`;

export const toCsv = (state: AppState): string => {
  const names = new Map(state.tasks.map((task) => [task.id, task.name]));
  const rows = state.log.map((row) =>
    [
      (row.taskId && names.get(row.taskId)) || noProject,
      new Date(row.start).toISOString(),
      new Date(row.end).toISOString(),
      row.ms,
      row.status,
      row.stars || "",
      row.note,
    ]
      .map(csvCell)
      .join(","),
  );
  return ["Task,Start,End,DurationMs,Status,Stars,Note", ...rows].join("\r\n");
};
