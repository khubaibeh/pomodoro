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
	CONSTRAINT "sessions_manual" CHECK(("__new_sessions"."status" = 'Manual') = ("__new_sessions"."mode" is null))
);
--> statement-breakpoint
INSERT INTO `__new_sessions`("id", "position", "task_id", "start_at", "end_at", "ms", "status", "planned", "stars", "note", "mode", "fast") SELECT "id", "position", "task_id", "start_at", "end_at", "ms", "status", "planned", "stars", "note", CASE WHEN "status" = 'Manual' THEN NULL ELSE coalesce("mode", 'Pomodoro') END, "fast" FROM `sessions`;--> statement-breakpoint
DROP TABLE `sessions`;--> statement-breakpoint
ALTER TABLE `__new_sessions` RENAME TO `sessions`;--> statement-breakpoint
CREATE INDEX `sessions_by_start` ON `sessions` (`start_at`);--> statement-breakpoint
CREATE INDEX `sessions_by_task` ON `sessions` (`task_id`,`start_at`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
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
	`notice` text,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`preset_id`) REFERENCES `presets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`review`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "timer_single" CHECK("__new_timer"."id" = 1),
	CONSTRAINT "timer_kind" CHECK("__new_timer"."kind" in ('Ready', 'AwaitingReview', 'BreakOver', 'Running', 'Paused')),
	CONSTRAINT "timer_run" CHECK(("__new_timer"."kind" in ('Running', 'Paused')) = ("__new_timer"."phase" in ('Focus', 'Break') and "__new_timer"."started_at" is not null and "__new_timer"."target" is not null and "__new_timer"."banked" is not null and "__new_timer"."plan_work" is not null and "__new_timer"."plan_rest" is not null and "__new_timer"."plan_long" is not null and "__new_timer"."plan_every" is not null and "__new_timer"."plan_auto" is not null)),
	CONSTRAINT "timer_idle" CHECK("__new_timer"."kind" in ('Running', 'Paused') or "__new_timer"."phase" is null),
	CONSTRAINT "timer_since" CHECK(("__new_timer"."kind" = 'Running') = ("__new_timer"."since" is not null)),
	CONSTRAINT "timer_review" CHECK(("__new_timer"."kind" = 'AwaitingReview') = ("__new_timer"."review" is not null))
);
--> statement-breakpoint
INSERT INTO `__new_timer`("id", "kind", "phase", "started_at", "target", "banked", "since", "plan_work", "plan_rest", "plan_long", "plan_every", "plan_auto", "task_id", "preset_id", "mode", "round", "review", "notice") SELECT "t"."id", CASE WHEN "t"."kind" <> 'Idle' THEN "t"."kind" WHEN "s"."id" IS NOT NULL THEN 'AwaitingReview' WHEN "t"."notice" = 'BreakOver' THEN 'BreakOver' ELSE 'Ready' END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE "t"."phase" END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE "t"."started_at" END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE "t"."target" END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE "t"."banked" END, CASE WHEN "t"."kind" = 'Running' THEN "t"."since" END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE coalesce("p"."work", 25) END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE coalesce("p"."rest", 5) END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE coalesce("p"."long", 15) END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE coalesce("p"."every", 4) END, CASE WHEN "t"."kind" = 'Idle' THEN NULL ELSE coalesce("p"."auto", 0) END, CASE WHEN EXISTS (SELECT 1 FROM `tasks` WHERE `tasks`."id" = "t"."task_id") THEN "t"."task_id" END, "t"."preset_id", "t"."mode", "t"."round", CASE WHEN "t"."kind" = 'Idle' THEN "s"."id" END, NULL FROM `timer` AS "t" LEFT JOIN `presets` AS "p" ON "p"."id" = "t"."preset_id" LEFT JOIN `sessions` AS "s" ON "s"."id" = "t"."review";--> statement-breakpoint
DROP TABLE `timer`;--> statement-breakpoint
ALTER TABLE `__new_timer` RENAME TO `timer`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
