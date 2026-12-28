import { type AppState, PresetId, initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Effect, FileSystem, Option } from "effect";
import * as NodePath from "node:path";
import { type Running, launch, miniTarget, outputDir, withProfile } from "../harness/app.ts";
import { connectPage } from "../harness/cdp.ts";
import { ensure, step, waitFor } from "../harness/check.ts";
import { has, press, submit, type } from "../harness/ax.ts";
import { dataWhen, databaseFile } from "../harness/data.ts";
import { go, storeWhen } from "../harness/page.ts";

const taskName = "Check the core loop";

const note = "Walked the loop from start to break";

const seed: AppState = {
  ...initialState,
  presetId: PresetId.make("quick-start"),
  settings: { ...initialState.settings, fast: true },
};

const addTask = ({ main, shot }: Running) =>
  Effect.gen(function* () {
    yield* press(main, "button", "Tasks");
    yield* press(main, "button", "Add task");
    yield* type(main, "Task", taskName);
    yield* submit(main, "Task");
    yield* storeWhen(main, "the task is in the store", (state) =>
      state.tasks.some((task) => task.name === taskName),
    );
    yield* shot("1-task");
  });

const focus = ({ main, shot }: Running) =>
  Effect.gen(function* () {
    yield* press(main, "button", "Timer");
    yield* press(main, "button", "Start focus");
    yield* storeWhen(
      main,
      "focus runs",
      (state) => Engine.isRunning(state) && Engine.currentPhase(state) === "Focus",
    );
    yield* shot("2-focus");
    const done = yield* storeWhen(
      main,
      "focus time is up",
      (state) => state.review !== null,
      "30 seconds",
    );
    const row = done.log[0];
    yield* ensure(row?.status === "Completed", "The finished focus is in the log");
    yield* ensure(done.taskId === row?.taskId, "The log row points at the task");
  });

const review = ({ main, shot }: Running) =>
  Effect.gen(function* () {
    if (!(yield* has(main, "button", "Save and start break"))) yield* go(main, "review");
    yield* type(main, "What did you get done?", note);
    yield* shot("3-review");
    yield* press(main, "button", "Save and start break");
    const saved = yield* storeWhen(
      main,
      "the review is saved and the break runs",
      (state) => state.review === null && Engine.currentPhase(state) === "Break",
    );
    yield* ensure(saved.log[0]?.note === note, "The note is on the log row");
    yield* shot("4-break");
    yield* storeWhen(
      main,
      "the break is over",
      (state) => state.notice === "BreakOver" && !Engine.isActive(state),
      "20 seconds",
    );
    yield* shot("5-break-over");
  });

const mini = ({ main, targets }: Running) =>
  Effect.gen(function* () {
    yield* main.evaluate("window.companion.openMini()");
    const url = yield* waitFor(
      "the mini view opens",
      Effect.map(targets, (all) =>
        Option.flatMap(miniTarget(all), (target) =>
          Option.fromNullishOr(target.webSocketDebuggerUrl),
        ),
      ),
    );
    const page = yield* connectPage(url);
    yield* waitFor(
      "the mini view renders",
      page
        .evaluate("(document.body?.childElementCount ?? 0) > 0")
        .pipe(Effect.map((ready) => (ready === true ? Option.some(true) : Option.none()))),
    );
    const fs = yield* FileSystem.FileSystem;
    yield* fs.makeDirectory(outputDir, { recursive: true });
    yield* fs.writeFile(NodePath.join(outputDir, "core-loop-6-mini.png"), yield* page.screenshot);
    yield* main.evaluate("window.companion.closeMini()");
    yield* waitFor(
      "the mini view closes",
      Effect.map(targets, (all) =>
        Option.isNone(miniTarget(all)) ? Option.some(true) : Option.none(),
      ),
    );
  }).pipe(Effect.scoped);

const loop = (profile: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const running = yield* launch(profile, "core-loop", { seed });
    yield* running.shot("0-start");
    yield* step("add a task", addTask(running));
    yield* step("start focus and wait for time-up", focus(running));
    yield* step("save the review and run the break", review(running));
    yield* step("open and close the mini view", mini(running));
    yield* step(
      "the database matches the store",
      dataWhen(
        profile,
        "the database holds the finished loop",
        (state) =>
          state.notice === "BreakOver" &&
          state.log.length === 1 &&
          state.log[0]?.note === note &&
          state.tasks.some((task) => task.name === taskName),
      ),
    );
    yield* step("quit", running.close);
    yield* ensure(
      !(yield* fs.exists(`${databaseFile(profile)}-wal`)),
      "The app closes the database cleanly",
    );
  }).pipe(Effect.scoped);

export const coreLoop = withProfile(loop);
