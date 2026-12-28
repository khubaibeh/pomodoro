import type { Pet } from "@pomodoro/core/model";
import type { Pose } from "@pomodoro/core/companion";

export type { Pose };

export const poseNames = {
  idle: "Ready",
  focus: "Focus",
  paused: "Paused",
  break: "Break",
  complete: "Complete",
  wave: "Hello",
} as const satisfies Record<Pose, string>;

export const tempos = {
  idle: 6.8,
  wave: 4.6,
  focus: 5.4,
  paused: 5.9,
  break: 6.1,
  complete: 3.6,
} as const satisfies Record<Pose, number>;

export const personalities = {
  pip: { rate: 1, delay: 0.04 },
  moss: { rate: 0.91, delay: 0.18 },
  luma: { rate: 1.06, delay: 0.29 },
} as const satisfies Record<Pet, { rate: number; delay: number }>;

export const breathPeriod = (pet: Pet): number => (pet === "moss" ? 5.2 : 4.3);
