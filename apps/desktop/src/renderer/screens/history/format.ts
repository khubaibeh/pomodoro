import { clockTime, startOfDay } from "@pomodoro/core/history";
import type { SessionRecord } from "@pomodoro/core/model";
import { app } from "../../state/app.svelte.ts";

export const dayTitle = (now: number, day: number): string =>
  day === 0
    ? "Today"
    : day === -1
      ? "Yesterday"
      : new Date(startOfDay(now, day)).toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "short",
        });

export const span = (row: SessionRecord): string =>
  `${clockTime(row.start)} – ${clockTime(row.end)}`;

export const taskName = (row: SessionRecord): string =>
  app.taskById(row.taskId)?.name ?? "Untitled session";
