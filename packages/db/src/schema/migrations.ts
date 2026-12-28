export const migrations = [
  {
    created: 1798447334047,
    hash: "b1cfff44c0be0cd2fcc34ea296644418e1a198a6bb936d651c9e263238dc37b1",
    statements: [
      'CREATE TABLE `companion` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`pet` text NOT NULL,\n\t`celebrated_stage` integer NOT NULL,\n\tCONSTRAINT "companion_single" CHECK("companion"."id" = 1)\n);\n',
      "\nCREATE TABLE `habit_days` (\n\t`habit_id` text NOT NULL,\n\t`day` text NOT NULL,\n\t`position` integer NOT NULL,\n\tPRIMARY KEY(`habit_id`, `day`),\n\tFOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade\n);\n",
      "\nCREATE TABLE `habits` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`position` integer NOT NULL,\n\t`name` text NOT NULL\n);\n",
      "\nCREATE TABLE `presets` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`position` integer NOT NULL,\n\t`name` text NOT NULL,\n\t`work` integer NOT NULL,\n\t`rest` integer NOT NULL,\n\t`long` integer NOT NULL,\n\t`every` integer NOT NULL,\n\t`auto` integer NOT NULL\n);\n",
      "\nCREATE TABLE `ratings` (\n\t`day` text PRIMARY KEY NOT NULL,\n\t`stars` integer NOT NULL\n);\n",
      "\nCREATE TABLE `sessions` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`position` integer NOT NULL,\n\t`task_id` text,\n\t`start_at` real NOT NULL,\n\t`end_at` real NOT NULL,\n\t`ms` real NOT NULL,\n\t`status` text NOT NULL,\n\t`planned` real NOT NULL,\n\t`stars` integer NOT NULL,\n\t`note` text NOT NULL,\n\t`mode` text,\n\t`fast` integer NOT NULL\n);\n",
      "\nCREATE INDEX `sessions_by_start` ON `sessions` (`start_at`);",
      "\nCREATE INDEX `sessions_by_task` ON `sessions` (`task_id`,`start_at`);",
      '\nCREATE TABLE `settings` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`dark` integer NOT NULL,\n\t`quiet` integer NOT NULL,\n\t`fast` integer NOT NULL,\n\t`rain` integer NOT NULL,\n\t`cafe` integer NOT NULL,\n\t`brown` integer NOT NULL,\n\t`block_social` integer NOT NULL,\n\t`block_shorts` integer NOT NULL,\n\t`block_messages` integer NOT NULL,\n\t`goal` integer NOT NULL,\n\t`paired` integer NOT NULL,\n\t`owned` integer NOT NULL,\n\t`sound_focus_only` integer NOT NULL,\n\tCONSTRAINT "settings_single" CHECK("settings"."id" = 1)\n);\n',
      "\nCREATE TABLE `steps` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`task_id` text NOT NULL,\n\t`position` integer NOT NULL,\n\t`text` text NOT NULL,\n\t`done` integer NOT NULL,\n\tFOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade\n);\n",
      "\nCREATE INDEX `steps_by_task` ON `steps` (`task_id`,`position`);",
      "\nCREATE TABLE `tasks` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`position` integer NOT NULL,\n\t`name` text NOT NULL,\n\t`project` text NOT NULL,\n\t`due` text NOT NULL,\n\t`done` integer NOT NULL\n);\n",
      "\nCREATE INDEX `tasks_by_project` ON `tasks` (`project`);",
      '\nCREATE TABLE `timer` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`kind` text NOT NULL,\n\t`phase` text,\n\t`started_at` real,\n\t`target` real,\n\t`banked` real,\n\t`since` real,\n\t`task_id` text,\n\t`preset_id` text NOT NULL,\n\t`mode` text NOT NULL,\n\t`round` integer NOT NULL,\n\t`review` text,\n\t`notice` text,\n\tFOREIGN KEY (`preset_id`) REFERENCES `presets`(`id`) ON UPDATE no action ON DELETE no action,\n\tCONSTRAINT "timer_single" CHECK("timer"."id" = 1),\n\tCONSTRAINT "timer_kind" CHECK("timer"."kind" in (\'Idle\', \'Running\', \'Paused\'))\n);\n',
    ],
  },
];
