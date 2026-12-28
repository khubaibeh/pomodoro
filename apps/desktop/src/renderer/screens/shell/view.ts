import { DisplayPhase } from "@pomodoro/core/phase";
import { fraction } from "@pomodoro/core/timer";
import type { FrameClock } from "../../components/timer/frame-clock.svelte.ts";
import { app } from "../../state/app.svelte.ts";

export const longDate = (at: number): string =>
  new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export const stamp = (at: number): string => {
  const date = new Date(at);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

export const actionLabel = (): string =>
  app.isRunning ? "Pause" : app.isPaused ? "Resume" : "Start";

export const runPhase = (): DisplayPhase =>
  DisplayPhase.$is("Paused")(app.display) ? app.display.of : app.display;

export const phaseAnnouncement = (): string =>
  app.isBreakOver ? `${app.phaseLabel}. Ready for round ${app.roundNo}` : app.phaseLabel;

export const skipLabel = (): string =>
  app.isBreak ? "Skip break" : app.nextOnSkip === "Break" ? "Skip to break" : "Skip session";

export const needsFrames = (): boolean => app.isRunning && app.settings.fast;

export const liveFraction = (clock: FrameClock): number =>
  app.isRunning ? fraction(app.state, Math.max(clock.now, app.now)) : app.fraction;
