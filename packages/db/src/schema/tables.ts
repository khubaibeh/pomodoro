import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

const flag = (name: string) => integer(name, { mode: "boolean" }).notNull();

export const presets = sqliteTable("presets", {
  id: text("id").primaryKey(),
  position: integer("position").notNull(),
  name: text("name").notNull(),
  work: integer("work").notNull(),
  rest: integer("rest").notNull(),
  long: integer("long").notNull(),
  every: integer("every").notNull(),
  auto: flag("auto"),
});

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
  (table) => [index("tasks_by_project").on(table.project)],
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
  (table) => [index("steps_by_task").on(table.taskId, table.position)],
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
  ],
);

export const habits = sqliteTable("habits", {
  id: text("id").primaryKey(),
  position: integer("position").notNull(),
  name: text("name").notNull(),
});

export const habitDays = sqliteTable(
  "habit_days",
  {
    habitId: text("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.habitId, table.day] })],
);

export const ratings = sqliteTable("ratings", {
  day: text("day").primaryKey(),
  stars: integer("stars").notNull(),
});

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
  (table) => [check("settings_single", sql`${table.id} = 1`)],
);

export const companion = sqliteTable(
  "companion",
  {
    id: integer("id").primaryKey(),
    pet: text("pet").notNull(),
    celebratedStage: integer("celebrated_stage").notNull(),
  },
  (table) => [check("companion_single", sql`${table.id} = 1`)],
);

export const timer = sqliteTable(
  "timer",
  {
    id: integer("id").primaryKey(),
    kind: text("kind", { enum: ["Idle", "Running", "Paused"] }).notNull(),
    phase: text("phase"),
    startedAt: real("started_at"),
    target: real("target"),
    banked: real("banked"),
    since: real("since"),
    taskId: text("task_id"),
    presetId: text("preset_id")
      .notNull()
      .references(() => presets.id),
    mode: text("mode").notNull(),
    round: integer("round").notNull(),
    review: text("review"),
    notice: text("notice"),
  },
  (table) => [
    check("timer_single", sql`${table.id} = 1`),
    check("timer_kind", sql`${table.kind} in ('Idle', 'Running', 'Paused')`),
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
