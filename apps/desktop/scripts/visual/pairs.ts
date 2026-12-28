import { type AppState, type Phase, Timer, minute } from "@pomodoro/core/model";
import { currentPreset, planOf } from "@pomodoro/core/timer";
import { Effect, Option, Schema } from "effect";
import { find, submit, type } from "../e2e/harness/ax.ts";
import type { Page } from "../e2e/harness/cdp.ts";
import { CheckError } from "../e2e/harness/check.ts";

export type Surface = "main" | "mini";

export interface Pair {
  readonly design: string;
  readonly route: string;
  readonly surface: Surface;
  readonly state: (seed: AppState, now: number) => AppState;
  readonly drive: (page: Page) => Effect.Effect<unknown, unknown>;
}

const Box = Schema.Struct({ model: Schema.Struct({ content: Schema.Array(Schema.Finite) }) });

const parseBox = Schema.decodeUnknownOption(Box);

const centerOf = (raw: unknown) =>
  Option.match(parseBox(raw), {
    onNone: () => Effect.fail(new CheckError({ message: "The control has no box" })),
    onSome: ({ model }) => {
      const [left = 0, top = 0, , , right = 0, bottom = 0] = model.content;
      return Effect.succeed({ x: (left + right) / 2, y: (top + bottom) / 2 });
    },
  });

const tap = (page: Page, name: string) =>
  Effect.gen(function* () {
    const control = yield* find(page, "button", name);
    const center = yield* centerOf(
      yield* page.send("DOM.getBoxModel", { backendNodeId: control.node }),
    );
    const at = { ...center, button: "left", clickCount: 1 };
    yield* page.send("Input.dispatchMouseEvent", { type: "mousePressed", ...at });
    yield* page.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at });
  });

const keep = (seed: AppState) => seed;

const still = (_page: Page) => Effect.void;

const running =
  (phase: Phase, seconds: number, minutes: number) =>
  (seed: AppState, now: number): AppState => ({
    ...seed,
    timer: Timer.cases.Running.make({
      phase,
      startedAt: now - seconds * 1000,
      since: now,
      banked: seconds * 1000,
      target: minutes * minute,
      plan: planOf(currentPreset(seed)),
    }),
  });

const paused =
  (phase: Phase, seconds: number, minutes: number) =>
  (seed: AppState, now: number): AppState => ({
    ...seed,
    timer: Timer.cases.Paused.make({
      phase,
      startedAt: now - seconds * 1000,
      banked: seconds * 1000,
      target: minutes * minute,
      plan: planOf(currentPreset(seed)),
    }),
  });

const focus = running("Focus", 428, 25);

const reviewing =
  (index: number) =>
  (seed: AppState): AppState => {
    const row = seed.log[index];
    return row ? { ...seed, timer: Timer.cases.AwaitingReview.make({ id: row.id }) } : seed;
  };

const noTasks = (seed: AppState): AppState => ({ ...seed, tasks: [], taskId: null, log: [] });

const tapAll = (page: Page, names: ReadonlyArray<string>) =>
  Effect.forEach(names, (name) => tap(page, name), { discard: true });

const logRow = (page: Page) => tap(page, "Edit the interview");

const main = (
  design: string,
  route: string,
  state: Pair["state"] = keep,
  drive: Pair["drive"] = still,
): Pair => ({ design, route, surface: "main", state, drive });

const mini = (design: string, state: Pair["state"] = keep): Pair => ({
  design,
  route: "timer",
  surface: "mini",
  state,
  drive: still,
});

export const pairs: ReadonlyArray<Pair> = [
  main("session/ready.html", "timer"),
  main("session/first-run.html", "timer", (seed) => ({
    ...noTasks(seed),
    round: 0,
    ratings: {},
    celebratedStage: 1,
  })),
  main("session/choose-task.html", "timer", keep, (page) => tap(page, "Edit the interview")),
  main("session/focus.html", "timer", focus),
  main("session/controls.html", "timer", focus, (page) => tap(page, "More")),
  main("session/paused.html", "timer", paused("Focus", 428, 25)),
  main("session/review.html", "review", reviewing(0)),
  main("session/review-early.html", "review", reviewing(2)),
  main("session/break.html", "timer", running("Break", 76, 5)),
  main("session/long-break.html", "timer", (seed, now) =>
    running("Break", 190, 15)({ ...seed, round: 4 }, now),
  ),
  main("session/break-over.html", "timer", (seed) => ({
    ...seed,
    round: 2,
    timer: Timer.cases.BreakOver.make({}),
  })),
  main("setup/modes.html", "timer", keep, (page) => tap(page, "Pomodoro")),
  main("setup/flow-mode.html", "timer", (seed, now) =>
    running("Focus", 23 * 60 + 8, 0)({ ...seed, mode: "Flow" }, now),
  ),
  main("setup/presets.html", "presets"),
  main("setup/custom.html", "custom"),
  main("setup/custom-error.html", "custom", keep, (page) =>
    Effect.gen(function* () {
      yield* type(page, "Name", "");
      yield* type(page, "Focus", "40", "spinbutton");
      yield* type(page, "Break", "10", "spinbutton");
      yield* type(page, "Long break", "20", "spinbutton");
      yield* tap(page, "Save and use");
    }),
  ),
  main("setup/sound.html", "sound"),
  main("setup/protection.html", "protection"),
  main("planning/today.html", "today"),
  main("planning/today-empty.html", "today", noTasks),
  main("planning/all-done.html", "today", (seed) => ({
    ...seed,
    tasks: seed.tasks.map((task) => ({
      ...task,
      done: true,
      steps: task.steps.map((step) => ({ ...step, done: true })),
    })),
  })),
  main("planning/task.html", "today", keep, (page) => tap(page, "Write the show notes")),
  main("planning/new-task.html", "new-task"),
  main("planning/new-task-error.html", "new-task", keep, (page) => submit(page, "Task")),
  main("planning/habits.html", "habits"),
  main("history/log.html", "log"),
  main("history/log-empty.html", "log", keep, (page) =>
    tapAll(page, ["Previous day", "Previous day", "Previous day", "Previous day"]),
  ),
  main("history/details.html", "log", keep, logRow),
  main("history/delete.html", "log", keep, (page) =>
    Effect.andThen(logRow(page), tap(page, "Delete")),
  ),
  main("history/edit-time.html", "log", keep, (page) =>
    Effect.andThen(logRow(page), tap(page, "Edit time")),
  ),
  main("history/add-time.html", "add-time"),
  main("history/overlap.html", "add-time", keep, (page) =>
    Effect.gen(function* () {
      yield* type(page, "Task", "Write the show notes");
      yield* type(page, "Start", "10:15");
      yield* type(page, "End", "10:45");
      yield* tap(page, "Add to log");
    }),
  ),
  main("history/week.html", "week"),
  main("history/month.html", "week", keep, (page) => tap(page, "Month")),
  main("history/projects.html", "projects"),
  main("companion/room.html", "room"),
  main("companion/unlocked.html", "room", (seed) => ({
    ...seed,
    celebratedStage: Math.max(1, seed.celebratedStage - 1),
  })),
  main("settings/settings.html", "settings"),
  main("settings/dark.html", "timer", (seed, now) =>
    focus({ ...seed, settings: { ...seed.settings, dark: true } }, now),
  ),
  main("settings/pair.html", "pair"),
  main("settings/paired.html", "pair", (seed) => ({
    ...seed,
    settings: { ...seed.settings, paired: true },
  })),
  main("settings/unlock.html", "unlock"),
  main("settings/owned.html", "unlock", (seed) => ({
    ...seed,
    settings: { ...seed.settings, owned: true },
  })),
  mini("surfaces/mini-ready.html"),
  mini("surfaces/mini-focus.html", focus),
  mini("surfaces/mini-paused.html", paused("Focus", 428, 25)),
  mini("surfaces/mini-break.html", running("Break", 76, 5)),
  mini("surfaces/mini-done.html", reviewing(0)),
];
