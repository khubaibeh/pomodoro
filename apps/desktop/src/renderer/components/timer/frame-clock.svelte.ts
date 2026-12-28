import { Effect } from "effect";
import { forkUntilCleanup, nextFrame } from "../shared/fiber.ts";
import { reducedMotion } from "../shared/motion.ts";

export type FrameClock = { readonly now: number };

export const useFrameClock = (active: () => boolean, read: () => number): FrameClock => {
  let now = $state(read());
  const tick = Effect.forever(
    Effect.tap(nextFrame, () =>
      Effect.sync(() => {
        now = read();
      }),
    ),
  );
  $effect(() => (active() && !reducedMotion() ? forkUntilCleanup(tick) : undefined));
  return {
    get now() {
      return now;
    },
  };
};
