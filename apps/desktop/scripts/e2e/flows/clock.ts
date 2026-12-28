import { initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Effect } from "effect";
import { launch, withProfile } from "../harness/app.ts";
import { press, shows } from "../harness/ax.ts";
import { ensure, step } from "../harness/check.ts";
import { storeWhen } from "../harness/page.ts";

const fixedNow = new Date(2026, 2, 2, 11, 12);

const flow = (profile: string) =>
  Effect.gen(function* () {
    const { main, shot, close } = yield* launch(profile, "clock", {
      seed: initialState,
      fixedNow,
    });

    yield* step(
      "dates follow the fixed clock",
      Effect.gen(function* () {
        yield* press(main, "button", "Tasks");
        yield* shows(main, "Monday 2 March");
      }),
    );

    yield* step(
      "a running focus does not move",
      Effect.gen(function* () {
        yield* press(main, "button", "Timer");
        yield* press(main, "button", "Start focus");
        const started = yield* storeWhen(main, "focus starts at the fixed time", (state) =>
          Engine.isRunning(state),
        );
        yield* ensure(
          Engine.elapsed(started, fixedNow.getTime()) === 0,
          "The focus starts at the fixed time",
        );
        const before = yield* main.evaluate("document.body.innerText");
        yield* Effect.sleep("2500 millis");
        const after = yield* main.evaluate("document.body.innerText");
        yield* ensure(before === after, "The screen text stays the same while the clock is fixed");
        yield* shot("fixed-clock");
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const clock = withProfile(flow);
