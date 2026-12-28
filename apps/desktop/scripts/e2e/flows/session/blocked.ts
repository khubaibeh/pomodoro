import { initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Effect } from "effect";
import { channels } from "../../../../src/preload/api.ts";
import { launch, withProfile } from "../../harness/app.ts";
import { absent, find, press, shows } from "../../harness/ax.ts";
import { step } from "../../harness/check.ts";
import { inMain } from "../../harness/page.ts";

const hit = { category: "social", app: "Instagram" };

const sendHit = (startedAt: number) =>
  `require("electron").BrowserWindow.getAllWindows().forEach((window) => window.webContents.send(${JSON.stringify(channels.blocked)}, ${JSON.stringify({ ...hit, startedAt })}))`;

const flow = (profile: string) =>
  Effect.gen(function* () {
    const seed = Engine.startFocus(initialState, { now: Date.now(), newId: () => "unused" });
    const startedAt = Engine.activeTimer(seed)?.startedAt ?? 0;
    const { main, mainProcess, shot, close } = yield* launch(profile, "blocked", { seed });

    yield* step(
      "a hit from an earlier session stays hidden",
      Effect.gen(function* () {
        const node = yield* mainProcess;
        yield* inMain(node, sendHit(startedAt - 60_000));
        yield* Effect.sleep("500 millis");
        yield* absent(main, "button", "Back to focus");
      }).pipe(Effect.scoped),
    );

    yield* step(
      "a blocked hit from main shows the blocked screen",
      Effect.gen(function* () {
        const node = yield* mainProcess;
        yield* inMain(node, sendHit(startedAt));
        yield* shows(main, "Instagram");
        yield* find(main, "button", "Back to focus");
        yield* shot("blocked");
      }).pipe(Effect.scoped),
    );

    yield* step(
      "dismiss it",
      Effect.gen(function* () {
        yield* press(main, "button", "Back to focus");
        yield* absent(main, "button", "Back to focus");
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const blocked = withProfile(flow);
