import { type AppState, encodeAppStateJson, parseAppState } from "@pomodoro/core/model";
import { type Duration, Effect, FileSystem, Option } from "effect";
import { testChannels } from "../../../src/preload/api.ts";
import type { Running } from "./app.ts";
import type { Page } from "./cdp.ts";
import { CheckError, waitFor } from "./check.ts";
import { writeData } from "./data.ts";

export const go = (page: Page, route: string) =>
  page.evaluate(`location.hash = ${JSON.stringify(`#/${route}`)}`);

export const store = (page: Page) =>
  page.evaluate("window.companion.loadSnapshot().then((snapshot) => snapshot.state)").pipe(
    Effect.flatMap((raw) =>
      Option.match(parseAppState(raw), {
        onNone: () => Effect.fail(new CheckError({ message: "The store holds an invalid state" })),
        onSome: Effect.succeed,
      }),
    ),
  );

export const storeWhen = (
  page: Page,
  message: string,
  test: (state: AppState) => boolean,
  timeout: Duration.Input = "10 seconds",
) =>
  waitFor(
    message,
    Effect.map(store(page), (state) => (test(state) ? Option.some(state) : Option.none())),
    timeout,
  );

export const readFile = (path: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    return yield* fs.readFileString(path).pipe(Effect.option);
  });

export const writeState = (profile: string, state: AppState) => writeData(profile, state);

export const replaceState = (running: Running, state: AppState) =>
  Effect.scoped(
    Effect.flatMap(running.mainProcess, (node) =>
      inMain(
        node,
        `require("electron").ipcMain.emit(${JSON.stringify(testChannels.replace)}, {}, ${JSON.stringify(encodeAppStateJson(state))})`,
      ),
    ),
  );

export const inMain = (page: Page, expression: string) =>
  page.send("Runtime.evaluate", {
    expression,
    includeCommandLineAPI: true,
    awaitPromise: true,
    returnByValue: true,
  });
