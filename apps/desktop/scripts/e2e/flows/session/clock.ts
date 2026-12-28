import { initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Effect, Option } from "effect";
import { launch, withProfile } from "../../harness/app.ts";
import { find, press, shows } from "../../harness/ax.ts";
import type { Page } from "../../harness/cdp.ts";
import { ensure, step, waitFor } from "../../harness/check.ts";
import { storeWhen } from "../../harness/page.ts";

const fixedNow = new Date(2026, 2, 2, 11, 12);

const dialReading = `JSON.stringify(Array.from(document.querySelectorAll('[role="timer"]'), (dial) => [
  dial.getAttribute("aria-label"),
  Array.from(dial.querySelectorAll("circle"), (ring) => [
    ring.getAttribute("stroke-dasharray"),
    ring.getAttribute("stroke-dashoffset"),
  ]),
]))`;

const settled = `document.getAnimations().every((animation) =>
  animation.playState !== "running" || animation.effect?.getComputedTiming().endTime === Infinity)`;

const readDial = (page: Page) =>
  waitFor(
    "the dial is drawn and its transitions are done",
    Effect.all([page.evaluate(dialReading), page.evaluate(settled)]).pipe(
      Effect.map(([reading, still]) =>
        typeof reading === "string" && reading !== "[]" && still === true
          ? Option.some(reading)
          : Option.none(),
      ),
    ),
  );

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
        yield* find(main, "button", "Pause");
        const before = yield* readDial(main);
        yield* Effect.sleep("2500 millis");
        const after = yield* readDial(main);
        yield* ensure(
          before === after,
          `The dial stays still while the clock is fixed, but went from ${before} to ${after}`,
        );
        yield* shot("fixed-clock");
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const clock = withProfile(flow);
