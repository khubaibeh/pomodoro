import { roomStage, earnedPoints } from "@pomodoro/core/companion";
import { makeSeedState } from "@pomodoro/core/seed";
import { Effect } from "effect";
import { randomUUID } from "node:crypto";
import { launch, withProfile } from "../../harness/app.ts";
import { absent, find, press, stateOf } from "../../harness/ax.ts";
import { ensure, step } from "../../harness/check.ts";
import { storeWhen } from "../../harness/page.ts";

const flow = (profile: string) =>
  Effect.gen(function* () {
    const seed = makeSeedState(Date.now(), randomUUID);
    const stage = roomStage(earnedPoints(seed));
    yield* ensure(stage > 1, "The seed has points past the first stage");
    const { main, shot, close } = yield* launch(profile, "companion", {
      seed: { ...seed, celebratedStage: 1 },
    });

    yield* step(
      "the unlock dialog shows and celebrates",
      Effect.gen(function* () {
        yield* find(main, "dialog", "New item:");
        yield* shot("unlocked");
        yield* press(main, "button", "Place it");
        yield* storeWhen(
          main,
          "the stage is celebrated",
          (state) => state.celebratedStage === stage,
        );
        yield* absent(main, "dialog", "New item:");
        yield* find(main, "heading", "Room");
      }),
    );

    yield* step(
      "pick another pet",
      Effect.gen(function* () {
        yield* press(main, "button", "Moss");
        yield* stateOf(main, "button", "Moss", "pressed", "true");
        yield* storeWhen(main, "Moss is the companion", (state) => state.settings.pet === "moss");
        yield* shot("room");
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const companion = withProfile(flow);
