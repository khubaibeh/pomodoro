import { type AppState, PresetId, initialState } from "@pomodoro/core/model";
import { Effect } from "effect";
import { launch, withProfile } from "../../harness/app.ts";
import { press, shows, slide, stateOf, type } from "../../harness/ax.ts";
import { step } from "../../harness/check.ts";
import { storeWhen } from "../../harness/page.ts";

const modes = ["Countdown", "Stopwatch", "Flow", "Pomodoro"] as const;

const studyOf = (state: AppState) => state.presets.find((preset) => preset.name === "Study");

const flow = (profile: string) =>
  Effect.gen(function* () {
    const { main, shot, close } = yield* launch(profile, "setup", { seed: initialState });

    yield* step(
      "switch between every mode",
      Effect.gen(function* () {
        let current: string = "Pomodoro";
        for (const mode of modes) {
          yield* press(main, "button", current);
          yield* press(main, "button", mode);
          yield* storeWhen(main, `the mode is ${mode}`, (state) => state.mode === mode);
          if (mode === "Countdown") yield* shot("countdown");
          current = mode;
        }
      }),
    );

    yield* step(
      "the custom preset form rejects bad input",
      Effect.gen(function* () {
        yield* press(main, "button", "Presets");
        yield* press(main, "button", "New preset");
        yield* press(main, "button", "Save and use");
        yield* shows(main, "Give the preset a name.");
        yield* type(main, "Name", "Study");
        yield* type(main, "Focus", "500", "spinbutton");
        yield* press(main, "button", "Save and use");
        yield* shows(main, "Use 1 to 180 minutes.");
      }),
    );

    yield* step(
      "save a custom preset and use it",
      Effect.gen(function* () {
        yield* type(main, "Focus", "40", "spinbutton");
        yield* type(main, "Break", "8", "spinbutton");
        yield* press(main, "button", "Save and use");
        yield* storeWhen(main, "the new preset is chosen", (state) => {
          const study = studyOf(state);
          return study?.work === 40 && study.rest === 8 && state.presetId === study.id;
        });
      }),
    );

    yield* step(
      "choose a built-in preset",
      Effect.gen(function* () {
        yield* press(main, "button", "Presets");
        yield* press(main, "button", "Classic");
        yield* storeWhen(
          main,
          "Classic is chosen",
          (state) => state.presetId === PresetId.make("classic"),
        );
      }),
    );

    yield* step(
      "set the sound mix and the focus-only switch",
      Effect.gen(function* () {
        yield* press(main, "button", "Sound mix");
        yield* slide(main, "Rain", 70);
        yield* slide(main, "Café", 20);
        yield* storeWhen(
          main,
          "the mix is saved",
          (state) => state.settings.mix.rain === 70 && state.settings.mix.cafe === 20,
        );
        yield* press(main, "switch", "Play during focus only");
        yield* stateOf(main, "switch", "Play during focus only", "checked", "false");
        yield* storeWhen(main, "focus-only is off", (state) => !state.settings.soundFocusOnly);
        yield* shot("sound");
        yield* press(main, "switch", "Play during focus only");
        yield* storeWhen(main, "focus-only is on", (state) => state.settings.soundFocusOnly);
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const setup = withProfile(flow);
