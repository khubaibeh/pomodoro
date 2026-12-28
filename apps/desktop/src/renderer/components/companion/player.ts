import type { Pet } from "@pomodoro/core/model";
import { Effect } from "effect";
import { nextFrame } from "../shared/fiber.ts";
import { companionArt } from "./art.ts";
import { breathPeriod, personalities, tempos, type Pose } from "./characters.ts";
import { rig, type Model } from "./rig.ts";

const clamp = (n: number): number => Math.max(0, Math.min(1, n));

const crossed = (from: number, to: number, mark: number): boolean =>
  to >= from ? from < mark && mark <= to : mark > from || mark <= to;

export type CompanionPlayer = {
  to: (next: Pose, instant: boolean) => void;
  advance: (seconds: number) => void;
  readonly moving: boolean;
};

export const makeCompanionPlayer = (
  host: HTMLElement,
  kind: Pet,
  initial: Pose,
): CompanionPlayer => {
  let pose = initial;
  let target = initial;
  let weight = 1;
  let still = true;
  const restPhase = (): number => (pose === "complete" ? 0.26 : personalities[kind].delay);
  let phase: number = personalities[kind].delay;
  let breathing = phase;
  let bridge = initial;
  let model: Model | undefined;

  const duration = (): number => tempos[pose] / personalities[kind].rate;

  const draw = (): void => model?.draw(phase, weight, breathing, bridge);

  const mount = (): void => {
    host.innerHTML = companionArt(kind, pose);
    const svg = host.querySelector("svg");
    model = svg ? rig(svg, kind, pose) : undefined;
    draw();
  };

  const settle = (): void => {
    if (target !== pose) {
      pose = target;
      phase = restPhase();
      weight = 1;
      mount();
    } else {
      weight = 1;
      draw();
    }
    still = true;
  };

  mount();

  return {
    to(next, instant) {
      if (weight === 1) bridge = next;
      if (next !== target) still = false;
      target = next;
      if (instant) settle();
    },
    advance(seconds) {
      const leaving = pose !== target;
      const airborne = pose === "complete" && kind !== "moss" && phase > 0.16 && phase < 0.39;
      const change = leaving && !airborne;
      const speed = pose === "paused" ? 0.82 : 1;
      breathing = (breathing + (seconds * speed) / breathPeriod(kind)) % 1;
      const from = phase;
      phase = (phase + (seconds / duration()) * (change ? weight : 1)) % 1;
      const release = pose === "focus" || pose === "break" ? 0.43 : 0.34;
      weight = clamp(weight + seconds * (change ? -1 / release : 1 / 0.46));
      if (!weight && leaving) {
        pose = target;
        phase = 0;
        mount();
        return;
      }
      if (!leaving && weight === 1 && crossed(from, phase, restPhase())) {
        phase = restPhase();
        still = true;
      }
      draw();
    },
    get moving() {
      return !still;
    },
  };
};

export const animate = (player: CompanionPlayer): Effect.Effect<void> =>
  Effect.gen(function* () {
    let last = yield* nextFrame;
    while (player.moving) {
      const at = yield* nextFrame;
      player.advance(Math.min(250, at - last) / 1000);
      last = at;
    }
  });
