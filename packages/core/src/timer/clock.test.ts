import { Clock, Effect } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { frozenClock } from "./clock.ts";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9, 0) });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("frozen clock", () => {
  it("reports the fixed time while sleep still waits for real", async () => {
    const at = new Date(2026, 11, 28, 11, 12);
    const measure = Effect.gen(function* () {
      const before = yield* Clock.currentTimeMillis;
      yield* Effect.sleep("2 seconds");
      const after = yield* Clock.currentTimeMillis;
      return { before, after };
    });
    const program = Effect.gen(function* () {
      const base = yield* Clock.Clock;
      return yield* measure.pipe(
        Effect.provideService(Clock.Clock, frozenClock(base, at.getTime())),
      );
    });
    const done = Effect.runPromise(program);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await done).toEqual({ before: at.getTime(), after: at.getTime() });
  });
});
