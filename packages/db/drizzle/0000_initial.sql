CREATE TABLE `companion` (
	`id` integer PRIMARY KEY NOT NULL,
	`pet` text NOT NULL,
	`celebrated_stage` integer NOT NULL,
	CONSTRAINT "companion_single" CHECK("companion"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `habit_days` (
	`habit_id` text NOT NULL,
	`day` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`habit_id`, `day`),
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `presets` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`work` integer NOT NULL,
	`rest` integer NOT NULL,
	`long` integer NOT NULL,
	`every` integer NOT NULL,
	`auto` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ratings` (
	`day` text PRIMARY KEY NOT NULL,
	`stars` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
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
	`fast` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sessions_by_start` ON `sessions` (`start_at`);--> statement-breakpoint
CREATE INDEX `sessions_by_task` ON `sessions` (`task_id`,`start_at`);--> statement-breakpoint
CREATE TABLE `settings` (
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
	CONSTRAINT "settings_single" CHECK("settings"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `steps` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	`done` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `steps_by_task` ON `steps` (`task_id`,`position`);--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`project` text NOT NULL,
	`due` text NOT NULL,
	`done` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tasks_by_project` ON `tasks` (`project`);--> statement-breakpoint
CREATE TABLE `timer` (
	`id` integer PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`phase` text,
	`started_at` real,
	`target` real,
	`banked` real,
	`since` real,
	`task_id` text,
	`preset_id` text NOT NULL,
	`mode` text NOT NULL,
	`round` integer NOT NULL,
	`review` text,
	`notice` text,
	FOREIGN KEY (`preset_id`) REFERENCES `presets`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "timer_single" CHECK("timer"."id" = 1),
	CONSTRAINT "timer_kind" CHECK("timer"."kind" in ('Idle', 'Running', 'Paused'))
);
