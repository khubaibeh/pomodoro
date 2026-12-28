import { Effect } from "effect";
import { app } from "../../state/app.svelte.ts";

export const nextFrame: Effect.Effect<number> = Effect.callback<number>((resume) => {
  const id = requestAnimationFrame((at) => resume(Effect.succeed(at)));
  return Effect.sync(() => cancelAnimationFrame(id));
});

export const forkUntilCleanup = <A>(effect: Effect.Effect<A>): (() => void) => {
  const fiber = app.runFork(effect);
  return () => fiber?.interruptUnsafe();
};
