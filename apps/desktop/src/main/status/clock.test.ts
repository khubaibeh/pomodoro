import { initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Effect, Fiber, Stream, SubscriptionRef } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { moments } from "./clock.ts";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9, 0) });
});

afterEach(() => {
  vi.useRealTimers();
});

const running = () => Engine.startFocus(initialState, { now: Date.now(), newId: () => "id" });

const count = (millis: number, change?: { readonly running: boolean }) =>
  Effect.gen(function* () {
    const ref = yield* SubscriptionRef.make(initialState);
    let seen = 0;
    const fiber = yield* SubscriptionRef.changes(ref).pipe(
      moments,
      Stream.runForEach(() =>
        Effect.sync(() => {
          seen += 1;
        }),
      ),
      Effect.forkChild,
    );
    yield* Effect.yieldNow;
    if (change) yield* SubscriptionRef.set(ref, change.running ? running() : initialState);
    yield* Effect.sleep(`${millis} millis`);
    yield* Fiber.interrupt(fiber);
    return seen;
  });

const settle = async <A>(effect: Effect.Effect<A>) => {
  const done = Effect.runPromise(effect);
  await vi.advanceTimersByTimeAsync(20_000);
  return done;
};

describe("main clock", () => {
  it("does not tick while idle", async () => {
    expect(await settle(count(10_000))).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ticks every second while a timer runs", async () => {
    expect(await settle(count(3500, { running: true }))).toBe(5);
  });
});
