import { initialState } from "@pomodoro/core/model";
import { Effect } from "effect";
import { channels } from "../../../src/preload/api.ts";
import { launch, withProfile } from "../harness/app.ts";
import { absent, find, press, shows } from "../harness/ax.ts";
import { step } from "../harness/check.ts";
import { inMain } from "../harness/page.ts";

const hit = { category: "social", app: "Instagram" };

const sendHit = `require("electron").BrowserWindow.getAllWindows().forEach((window) => window.webContents.send(${JSON.stringify(channels.blocked)}, ${JSON.stringify(hit)}))`;

const flow = (profile: string) =>
  Effect.gen(function* () {
    const { main, mainProcess, shot, close } = yield* launch(profile, "blocked", {
      seed: initialState,
    });

    yield* step(
      "a blocked hit from main shows the blocked screen",
      Effect.gen(function* () {
        const node = yield* mainProcess;
        yield* inMain(node, sendHit);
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
