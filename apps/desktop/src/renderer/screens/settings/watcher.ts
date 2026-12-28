import { Watcher } from "@pomodoro/core/status";
import type { BadgeTone } from "../../components/badge/badge.styles.ts";

export const watcherLabel = (watcher: Watcher): string | undefined =>
  Watcher.match(watcher, {
    Off: () => undefined,
    Watching: () => undefined,
    Starting: () => "Starting",
    Backoff: () => "Retrying",
    Failed: () => "Not working",
  });

type WatchBadge = { readonly label: string; readonly tone: BadgeTone };

export const watcherBadge = (watcher: Watcher): WatchBadge | undefined =>
  Watcher.match(watcher, {
    Off: (): WatchBadge | undefined => undefined,
    Starting: (): WatchBadge => ({ label: "Starting", tone: "info" }),
    Watching: (): WatchBadge => ({ label: "Watching", tone: "success" }),
    Backoff: (state): WatchBadge => ({
      label: `Retrying · attempt ${state.attempt}`,
      tone: "warning",
    }),
    Failed: (): WatchBadge => ({ label: "Not working", tone: "warning" }),
  });
