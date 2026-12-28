import { makeSeedState } from "@pomodoro/core/seed";
import { Effect, FileSystem, Option } from "effect";
import { randomUUID } from "node:crypto";
import { launch, withProfile } from "../../harness/app.ts";
import type { Page } from "../../harness/cdp.ts";
import { absent, find, press } from "../../harness/ax.ts";
import { ensure, step, waitFor } from "../../harness/check.ts";
import { readFile, store, storeWhen } from "../../harness/page.ts";

const rootLight = (page: Page) =>
  page.evaluate(`(() => {
    const [r, g, b] = getComputedStyle(document.body.firstElementChild).backgroundColor.match(/\\d+/g).map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  })()`);

const looks = (page: Page, tone: "dark" | "light") =>
  waitFor(
    `the root looks ${tone}`,
    Effect.map(rootLight(page), (light) =>
      typeof light === "number" && (tone === "dark" ? light < 0.3 : light > 0.7)
        ? Option.some(light)
        : Option.none(),
    ),
  );

const flow = (profile: string) =>
  Effect.gen(function* () {
    const seed = makeSeedState(Date.now(), randomUUID);
    const fs = yield* FileSystem.FileSystem;
    const { main, shot, close, csvPath } = yield* launch(profile, "settings", { seed });

    yield* step(
      "dark mode applies to the root",
      Effect.gen(function* () {
        yield* press(main, "button", "Settings");
        yield* looks(main, "light");
        yield* press(main, "switch", "Dark mode");
        yield* storeWhen(main, "dark mode is saved", (state) => state.settings.dark);
        yield* looks(main, "dark");
        yield* shot("dark");
        yield* press(main, "switch", "Dark mode");
        yield* looks(main, "light");
      }),
    );

    yield* step(
      "export the CSV",
      Effect.gen(function* () {
        yield* press(main, "button", "Export CSV");
        yield* waitFor("the CSV file is written", readFile(csvPath));
        const bytes = yield* fs.readFile(csvPath);
        yield* ensure(
          bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf,
          "The CSV starts with a byte order mark",
        );
        const text = new TextDecoder().decode(bytes);
        const lines = text.trim().split(/\r?\n/);
        yield* ensure(
          lines.length === seed.log.length + 1,
          `The CSV has a header and ${seed.log.length} rows, not ${lines.length - 1}`,
        );
        yield* fs.remove(csvPath);
      }),
    );

    yield* step(
      "keep the data when the confirm is dismissed",
      Effect.gen(function* () {
        yield* press(main, "button", "Clear all data");
        yield* find(main, "dialog", "Clear all data?");
        yield* press(main, "button", "Keep it");
        yield* absent(main, "dialog", "Clear all data?");
        yield* ensure((yield* store(main)).log.length === seed.log.length, "The log is intact");
      }),
    );

    yield* step(
      "clear all data after the confirm",
      Effect.gen(function* () {
        yield* press(main, "button", "Clear all data");
        yield* find(main, "dialog", "Clear all data?");
        yield* press(main, "button", "Clear all data");
        yield* storeWhen(
          main,
          "the data is gone",
          (state) => state.log.length === 0 && state.tasks.length === 0,
        );
      }),
    );

    yield* close;
  }).pipe(Effect.scoped);

export const settings = withProfile(flow);
