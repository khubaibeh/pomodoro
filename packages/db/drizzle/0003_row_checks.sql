PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_companion` (
	`id` integer PRIMARY KEY NOT NULL,
	`pet` text NOT NULL,
	`celebrated_stage` integer NOT NULL,
	CONSTRAINT "companion_single" CHECK("__new_companion"."id" = 1),
	CONSTRAINT "companion_pet" CHECK("__new_companion"."pet" in ('pip', 'moss', 'luma')),
	CONSTRAINT "companion_stage" CHECK("__new_companion"."celebrated_stage" >= 1)
);
--> statement-breakpoint
INSERT INTO `__new_companion`("id", "pet", "celebrated_stage") SELECT "id", "pet", "celebrated_stage" FROM `companion`;--> statement-breakpoint
DROP TABLE `companion`;--> statement-breakpoint
ALTER TABLE `__new_companion` RENAME TO `companion`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_habit_days` (
	`habit_id` text NOT NULL,
	`day` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`habit_id`, `day`),
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "habit_days_day" CHECK("__new_habit_days"."day" glob '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);
--> statement-breakpoint
INSERT INTO `__new_habit_days`("habit_id", "day", "position") SELECT "habit_id", "day", "position" FROM `habit_days`;--> statement-breakpoint
DROP TABLE `habit_days`;--> statement-breakpoint
ALTER TABLE `__new_habit_days` RENAME TO `habit_days`;--> statement-breakpoint
CREATE TABLE `__new_habits` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	CONSTRAINT "habits_name" CHECK("__new_habits"."name" <> '' and "__new_habits"."name" = trim("__new_habits"."name") and length("__new_habits"."name") <= 120)
);
--> statement-breakpoint
INSERT INTO `__new_habits`("id", "position", "name") SELECT "id", "position", "name" FROM `habits`;--> statement-breakpoint
DROP TABLE `habits`;--> statement-breakpoint
ALTER TABLE `__new_habits` RENAME TO `habits`;--> statement-breakpoint
CREATE TABLE `__new_presets` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`work` integer NOT NULL,
	`rest` integer NOT NULL,
	`long` integer NOT NULL,
	`every` integer NOT NULL,
	`auto` integer NOT NULL,
	CONSTRAINT "presets_name" CHECK("__new_presets"."name" <> '' and "__new_presets"."name" = trim("__new_presets"."name") and length("__new_presets"."name") <= 120),
	CONSTRAINT "presets_minutes" CHECK("__new_presets"."work" between 1 and 180 and "__new_presets"."rest" between 1 and 180 and "__new_presets"."long" between 1 and 180),
	CONSTRAINT "presets_every" CHECK("__new_presets"."every" between 2 and 12)
);
--> statement-breakpoint
INSERT INTO `__new_presets`("id", "position", "name", "work", "rest", "long", "every", "auto") SELECT "id", "position", "name", "work", "rest", "long", "every", "auto" FROM `presets`;--> statement-breakpoint
DROP TABLE `presets`;--> statement-breakpoint
ALTER TABLE `__new_presets` RENAME TO `presets`;--> statement-breakpoint
CREATE TABLE `__new_ratings` (
	`day` text PRIMARY KEY NOT NULL,
	`stars` integer NOT NULL,
	CONSTRAINT "ratings_day" CHECK("__new_ratings"."day" glob '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
	CONSTRAINT "ratings_stars" CHECK("__new_ratings"."stars" between 1 and 5)
);
--> statement-breakpoint
INSERT INTO `__new_ratings`("day", "stars") SELECT "day", "stars" FROM `ratings`;--> statement-breakpoint
DROP TABLE `ratings`;--> statement-breakpoint
ALTER TABLE `__new_ratings` RENAME TO `ratings`;--> statement-breakpoint
CREATE TABLE `__new_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`task_id` text,
	`start_at` real NOT NULL,
	`end_at` real NOT NULL,
	`ms` real NOT NULL,
	`status` text NOT NULL,
	`planned` real NOT NULL,
	`stars` integer NOT NULL,
	`note` text NOT NULL,
	`mode` text,
	`fast` integer NOT NULL,
	CONSTRAINT "sessions_manual" CHECK(("__new_sessions"."status" = 'Manual') = ("__new_sessions"."mode" is null)),
	CONSTRAINT "sessions_status" CHECK("__new_sessions"."status" in ('Completed', 'Ended early', 'Manual', 'Skipped')),
	CONSTRAINT "sessions_mode" CHECK("__new_sessions"."mode" is null or "__new_sessions"."mode" in ('Pomodoro', 'Flow', 'Countdown', 'Stopwatch')),
	CONSTRAINT "sessions_stars" CHECK("__new_sessions"."stars" between 0 and 5),
	CONSTRAINT "sessions_times" CHECK("__new_sessions"."start_at" >= 0 and "__new_sessions"."end_at" >= 0 and "__new_sessions"."ms" >= 0 and "__new_sessions"."planned" >= 0),
	CONSTRAINT "sessions_note" CHECK("__new_sessions"."note" = trim("__new_sessions"."note") and length("__new_sessions"."note") <= 2000)
);
--> statement-breakpoint
INSERT INTO `__new_sessions`("id", "position", "task_id", "start_at", "end_at", "ms", "status", "planned", "stars", "note", "mode", "fast") SELECT "id", "position", "task_id", "start_at", "end_at", "ms", "status", "planned", "stars", trim("note", ' ' || char(9, 10, 11, 12, 13)), "mode", "fast" FROM `sessions`;--> statement-breakpoint
DROP TABLE `sessions`;--> statement-breakpoint
ALTER TABLE `__new_sessions` RENAME TO `sessions`;--> statement-breakpoint
CREATE INDEX `sessions_by_start` ON `sessions` (`start_at`);--> statement-breakpoint
CREATE INDEX `sessions_by_task` ON `sessions` (`task_id`,`start_at`);--> statement-breakpoint
CREATE TABLE `__new_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`dark` integer NOT NULL,
	`quiet` integer NOT NULL,
	`fast` integer NOT NULL,
	`rain` integer NOT NULL,
	`cafe` integer NOT NULL,
	`brown` integer NOT NULL,
	`block_social` integer NOT NULL,
	`block_shorts` integer NOT NULL,
	`block_messages` integer NOT NULL,
	`goal` integer NOT NULL,
	`paired` integer NOT NULL,
	`owned` integer NOT NULL,
	`sound_focus_only` integer NOT NULL,
	CONSTRAINT "settings_single" CHECK("__new_settings"."id" = 1),
	CONSTRAINT "settings_volume" CHECK("__new_settings"."rain" between 0 and 100 and "__new_settings"."cafe" between 0 and 100 and "__new_settings"."brown" between 0 and 100),
	CONSTRAINT "settings_goal" CHECK("__new_settings"."goal" between 1 and 1440)
);
--> statement-breakpoint
INSERT INTO `__new_settings`("id", "dark", "quiet", "fast", "rain", "cafe", "brown", "block_social", "block_shorts", "block_messages", "goal", "paired", "owned", "sound_focus_only") SELECT "id", "dark", "quiet", "fast", "rain", "cafe", "brown", "block_social", "block_shorts", "block_messages", "goal", "paired", "owned", "sound_focus_only" FROM `settings`;--> statement-breakpoint
DROP TABLE `settings`;--> statement-breakpoint
ALTER TABLE `__new_settings` RENAME TO `settings`;--> statement-breakpoint
CREATE TABLE `__new_steps` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	`done` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "steps_text" CHECK("__new_steps"."text" <> '' and "__new_steps"."text" = trim("__new_steps"."text") and length("__new_steps"."text") <= 120)
);
--> statement-breakpoint
INSERT INTO `__new_steps`("id", "task_id", "position", "text", "done") SELECT "id", "task_id", "position", "text", "done" FROM `steps`;--> statement-breakpoint
DROP TABLE `steps`;--> statement-breakpoint
ALTER TABLE `__new_steps` RENAME TO `steps`;--> statement-breakpoint
CREATE INDEX `steps_by_task` ON `steps` (`task_id`,`position`);--> statement-breakpoint
CREATE TABLE `__new_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`project` text NOT NULL,
	`due` text NOT NULL,
	`done` integer NOT NULL,
	CONSTRAINT "tasks_name" CHECK("__new_tasks"."name" <> '' and "__new_tasks"."name" = trim("__new_tasks"."name") and length("__new_tasks"."name") <= 120),
	CONSTRAINT "tasks_project" CHECK("__new_tasks"."project" <> '' and "__new_tasks"."project" = trim("__new_tasks"."project") and length("__new_tasks"."project") <= 120),
	CONSTRAINT "tasks_due" CHECK("__new_tasks"."due" glob '[0-2][0-9]:[0-5][0-9]')
);
--> statement-breakpoint
INSERT INTO `__new_tasks`("id", "position", "name", "project", "due", "done") SELECT "id", "position", "name", "project", "due", "done" FROM `tasks`;--> statement-breakpoint
DROP TABLE `tasks`;--> statement-breakpoint
ALTER TABLE `__new_tasks` RENAME TO `tasks`;--> statement-breakpoint
CREATE INDEX `tasks_by_project` ON `tasks` (`project`);--> statement-breakpoint
CREATE TABLE `__new_timer` (
	`id` integer PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`phase` text,
	`started_at` real,
	`target` real,
	`banked` real,
	`since` real,
	`plan_work` integer,
	`plan_rest` integer,
	`plan_long` integer,
	`plan_every` integer,
	`plan_auto` integer,
	`task_id` text,
	`preset_id` text NOT NULL,
	`mode` text NOT NULL,
	`round` integer NOT NULL,
	`review` text,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`preset_id`) REFERENCES `presets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`review`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "timer_single" CHECK("__new_timer"."id" = 1),
	CONSTRAINT "timer_kind" CHECK("__new_timer"."kind" in ('Ready', 'AwaitingReview', 'BreakOver', 'Running', 'Paused')),
	CONSTRAINT "timer_run" CHECK(("__new_timer"."kind" in ('Running', 'Paused')) = ("__new_timer"."phase" in ('Focus', 'Break') and "__new_timer"."started_at" is not null and "__new_timer"."target" is not null and "__new_timer"."banked" is not null and "__new_timer"."plan_work" is not null and "__new_timer"."plan_rest" is not null and "__new_timer"."plan_long" is not null and "__new_timer"."plan_every" is not null and "__new_timer"."plan_auto" is not null)),
	CONSTRAINT "timer_idle" CHECK("__new_timer"."kind" in ('Running', 'Paused') or "__new_timer"."phase" is null),
	CONSTRAINT "timer_since" CHECK(("__new_timer"."kind" = 'Running') = ("__new_timer"."since" is not null)),
	CONSTRAINT "timer_review" CHECK(("__new_timer"."kind" = 'AwaitingReview') = ("__new_timer"."review" is not null)),
	CONSTRAINT "timer_mode" CHECK("__new_timer"."mode" in ('Pomodoro', 'Flow', 'Countdown', 'Stopwatch')),
	CONSTRAINT "timer_round" CHECK("__new_timer"."round" >= 0),
	CONSTRAINT "timer_plan" CHECK("__new_timer"."plan_work" between 1 and 180 and "__new_timer"."plan_rest" between 1 and 180 and "__new_timer"."plan_long" between 1 and 180 and "__new_timer"."plan_every" between 2 and 12),
	CONSTRAINT "timer_times" CHECK("__new_timer"."started_at" >= 0 and "__new_timer"."target" >= 0 and "__new_timer"."banked" >= 0 and "__new_timer"."since" >= 0)
);
--> statement-breakpoint
INSERT INTO `__new_timer`("id", "kind", "phase", "started_at", "target", "banked", "since", "plan_work", "plan_rest", "plan_long", "plan_every", "plan_auto", "task_id", "preset_id", "mode", "round", "review") SELECT "id", "kind", "phase", "started_at", "target", "banked", "since", "plan_work", "plan_rest", "plan_long", "plan_every", "plan_auto", "task_id", "preset_id", "mode", "round", "review" FROM `timer`;--> statement-breakpoint
DROP TABLE `timer`;--> statement-breakpoint
ALTER TABLE `__new_timer` RENAME TO `timer`;