import { fraction } from "@pomodoro/core/timer";
import type { FrameClock } from "../../components/timer/frame-clock.svelte.ts";
import { app } from "../../state/app.svelte.ts";

export const longDate = (at: number): string =>
  new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export const stamp = (at: number): string => {
  const date = new Date(at);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

export const phaseName = (): string =>
  app.isPaused
    ? "Paused"
    : app.isBreak
      ? app.isLong
        ? "Long break"
        : "Short break"
      : app.isActive
        ? app.isCountUp
          ? "Flow"
          : "Focusing"
        : "Ready";

export const actionLabel = (): string =>
  app.isRunning ? "Pause" : app.isPaused ? "Resume" : "Start";

export const phaseAnnouncement = (): string =>
  app.isActive
    ? phaseName()
    : app.review !== undefined
      ? "Session complete"
      : app.notice === "BreakOver"
        ? `Break over. Ready for round ${app.roundNo}`
        : "Ready";

export const needsFrames = (): boolean => app.isRunning && app.settings.fast;

export const liveFraction = (clock: FrameClock): number =>
  app.isRunning ? fraction(app.state, Math.max(clock.now, app.now)) : app.fraction;
