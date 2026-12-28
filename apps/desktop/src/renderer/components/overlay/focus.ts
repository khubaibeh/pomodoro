import { Effect } from "effect";
import { app } from "../../state/app.svelte.ts";
import { nextFrame } from "../shared/fiber.ts";

export const activeElement = (): HTMLElement | undefined =>
  document.activeElement instanceof HTMLElement ? document.activeElement : undefined;

const restore = (target: HTMLElement | undefined): void => {
  const lost = document.activeElement === null || document.activeElement === document.body;
  if (lost && target?.isConnected) target.focus();
};

export const returnFocus = (node: Element, target: HTMLElement | undefined): void => {
  app.runFork(
    Effect.gen(function* () {
      while (node.isConnected) yield* nextFrame;
      restore(target);
    }).pipe(Effect.timeoutOption("2 seconds")),
  );
};
