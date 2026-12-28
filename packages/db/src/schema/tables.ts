import { relations, sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

const flag = (name: string) => integer(name, { mode: "boolean" }).notNull();

export const modes = ["Pomodoro", "Flow", "Countdown", "Stopwatch"] as const;

export const statuses = ["Completed", "Ended early", "Manual", "Skipped"] as const;

export const pets = ["pip", "moss", "luma"] as const;

const literal = (value: number | string) =>
  sql.raw(typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`);

const named = (column: AnySQLiteColumn) =>
  sql`${column} <> '' and ${column} = trim(${column}) and length(${column}) <= ${literal(120)}`;

const between = (column: AnySQLiteColumn, minimum: number, maximum: number) =>
  sql`${column} between ${literal(minimum)} and ${literal(maximum)}`;

const atLeast = (column: AnySQLiteColumn, minimum: number) => sql`${column} >= ${literal(minimum)}`;

const oneOf = (column: AnySQLiteColumn, values: ReadonlyArray<string>) =>
  sql`${column} in (${sql.join(values.map(literal), sql`, `)})`;

const dayPattern = sql`'[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'`;

export const presets = sqliteTable(
  "presets",
  {
    id: text("id").primaryKey(),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    work: integer("work").notNull(),
    rest: integer("rest").notNull(),
    long: integer("long").notNull(),
    every: integer("every").notNull(),
    auto: flag("auto"),
  },
  (table) => [
    check("presets_name", named(table.name)),
    check(
      "presets_minutes",
      sql`${between(table.work, 1, 180)} and ${between(table.rest, 1, 180)} and ${between(table.long, 1, 180)}`,
    ),
    check("presets_every", between(table.every, 2, 12)),
  ],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    project: text("project").notNull(),
    due: text("due").notNull(),
    done: flag("done"),
  },
  (table) => [
    index("tasks_by_project").on(table.project),
    check("tasks_name", named(table.name)),
    check("tasks_project", named(table.project)),
    check("tasks_due", sql`${table.due} glob '[0-2][0-9]:[0-5][0-9]'`),
  ],
);

export const steps = sqliteTable(
  "steps",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    done: flag("done"),
  },
  (table) => [
    index("steps_by_task").on(table.taskId, table.position),
    check("steps_text", named(table.text)),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    position: integer("position").notNull(),
    taskId: text("task_id"),
    start: real("start_at").notNull(),
    end: real("end_at").notNull(),
    ms: real("ms").notNull(),
    status: text("status").notNull(),
    planned: real("planned").notNull(),
    stars: integer("stars").notNull(),
    note: text("note").notNull(),
    mode: text("mode"),
    fast: flag("fast"),
  },
  (table) => [
    index("sessions_by_start").on(table.start),
    index("sessions_by_task").on(table.taskId, table.start),
    check("sessions_manual", sql`(${table.status} = 'Manual') = (${table.mode} is null)`),
    check("sessions_status", oneOf(table.status, statuses)),
    check("sessions_mode", sql`${table.mode} is null or ${oneOf(table.mode, modes)}`),
    check("sessions_stars", between(table.stars, 0, 5)),
    check(
      "sessions_times",
      sql`${atLeast(table.start, 0)} and ${atLeast(table.end, 0)} and ${atLeast(table.ms, 0)} and ${atLeast(table.planned, 0)}`,
    ),
    check(
      "sessions_note",
      sql`${table.note} = trim(${table.note}) and length(${table.note}) <= ${literal(2000)}`,
    ),
  ],
);

export const habits = sqliteTable(
  "habits",
  {
    id: text("id").primaryKey(),
    position: integer("position").notNull(),
    name: text("name").notNull(),
  },
  (table) => [check("habits_name", named(table.name))],
);

export const habitDays = sqliteTable(
  "habit_days",
  {
    habitId: text("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.habitId, table.day] }),
    check("habit_days_day", sql`${table.day} glob ${dayPattern}`),
  ],
);

export const ratings = sqliteTable(
  "ratings",
  {
    day: text("day").primaryKey(),
    stars: integer("stars").notNull(),
  },
  (table) => [
    check("ratings_day", sql`${table.day} glob ${dayPattern}`),
    check("ratings_stars", between(table.stars, 1, 5)),
  ],
);

export const settings = sqliteTable(
  "settings",
  {
    id: integer("id").primaryKey(),
    dark: flag("dark"),
    quiet: flag("quiet"),
    fast: flag("fast"),
    rain: integer("rain").notNull(),
    cafe: integer("cafe").notNull(),
    brown: integer("brown").notNull(),
    social: flag("block_social"),
    shorts: flag("block_shorts"),
    messages: flag("block_messages"),
    goal: integer("goal").notNull(),
    paired: flag("paired"),
    owned: flag("owned"),
    soundFocusOnly: flag("sound_focus_only"),
  },
  (table) => [
    check("settings_single", sql`${table.id} = 1`),
    check(
      "settings_volume",
      sql`${between(table.rain, 0, 100)} and ${between(table.cafe, 0, 100)} and ${between(table.brown, 0, 100)}`,
    ),
    check("settings_goal", between(table.goal, 1, 1440)),
  ],
);

export const companion = sqliteTable(
  "companion",
  {
    id: integer("id").primaryKey(),
    pet: text("pet").notNull(),
    celebratedStage: integer("celebrated_stage").notNull(),
  },
  (table) => [
    check("companion_single", sql`${table.id} = 1`),
    check("companion_pet", oneOf(table.pet, pets)),
    check("companion_stage", atLeast(table.celebratedStage, 1)),
  ],
);

export const timerKinds = ["Ready", "AwaitingReview", "BreakOver", "Running", "Paused"] as const;

export const timer = sqliteTable(
  "timer",
  {
    id: integer("id").primaryKey(),
    kind: text("kind", { enum: timerKinds }).notNull(),
    phase: text("phase"),
    startedAt: real("started_at"),
    target: real("target"),
    banked: real("banked"),
    since: real("since"),
    planWork: integer("plan_work"),
    planRest: integer("plan_rest"),
    planLong: integer("plan_long"),
    planEvery: integer("plan_every"),
    planAuto: integer("plan_auto", { mode: "boolean" }),
    taskId: text("task_id").references(() => tasks.id, { onDelete: "set null" }),
    presetId: text("preset_id")
      .notNull()
      .references(() => presets.id),
    mode: text("mode").notNull(),
    round: integer("round").notNull(),
    review: text("review").references(() => sessions.id, { onDelete: "set null" }),
  },
  (table) => [
    check("timer_single", sql`${table.id} = 1`),
    check(
      "timer_kind",
      sql`${table.kind} in ('Ready', 'AwaitingReview', 'BreakOver', 'Running', 'Paused')`,
    ),
    check(
      "timer_run",
      sql`(${table.kind} in ('Running', 'Paused')) = (${table.phase} in ('Focus', 'Break') and ${table.startedAt} is not null and ${table.target} is not null and ${table.banked} is not null and ${table.planWork} is not null and ${table.planRest} is not null and ${table.planLong} is not null and ${table.planEvery} is not null and ${table.planAuto} is not null)`,
    ),
    check("timer_idle", sql`${table.kind} in ('Running', 'Paused') or ${table.phase} is null`),
    check("timer_since", sql`(${table.kind} = 'Running') = (${table.since} is not null)`),
    check("timer_review", sql`(${table.kind} = 'AwaitingReview') = (${table.review} is not null)`),
    check("timer_mode", oneOf(table.mode, modes)),
    check("timer_round", atLeast(table.round, 0)),
    check(
      "timer_plan",
      sql`${between(table.planWork, 1, 180)} and ${between(table.planRest, 1, 180)} and ${between(table.planLong, 1, 180)} and ${between(table.planEvery, 2, 12)}`,
    ),
    check(
      "timer_times",
      sql`${atLeast(table.startedAt, 0)} and ${atLeast(table.target, 0)} and ${atLeast(table.banked, 0)} and ${atLeast(table.since, 0)}`,
    ),
  ],
);

export const tasksRelations = relations(tasks, ({ many }) => ({ steps: many(steps) }));

export const stepsRelations = relations(steps, ({ one }) => ({
  task: one(tasks, { fields: [steps.taskId], references: [tasks.id] }),
}));

export const habitsRelations = relations(habits, ({ many }) => ({ days: many(habitDays) }));

export const habitDaysRelations = relations(habitDays, ({ one }) => ({
  habit: one(habits, { fields: [habitDays.habitId], references: [habits.id] }),
}));
