import { formatClock } from "@pomodoro/core/format";
import { type IntentName, expectOf } from "@pomodoro/core/intent";
import type { AppState } from "@pomodoro/core/model";
import { displayPhase, phaseLabel } from "@pomodoro/core/phase";
import * as Engine from "@pomodoro/core/timer";
import { Clock, Effect, Stream } from "effect";
import { Menu, nativeImage, Tray } from "electron";
import { Data } from "../db/data.ts";
import { Shell } from "../windows/shell.ts";
import { moments } from "./clock.ts";
import { type Mark, markPng } from "./icon.ts";

const steps = 48;

const markFor = (state: AppState, now: number): Mark => {
  if (!Engine.isActive(state)) return { tone: "brand", filled: 0 };
  const filled = Engine.isCountUp(state)
    ? 1
    : Math.ceil((1 - Engine.fraction(state, now)) * steps) / steps;
  if (Engine.isPaused(state)) return { tone: "paused", filled };
  return { tone: Engine.isBreak(state) ? "break" : "focus", filled };
};

const imageFor = (mark: Mark) => {
  const image = nativeImage.createEmpty();
  image.addRepresentation({ scaleFactor: 1, buffer: markPng(16, mark) });
  image.addRepresentation({ scaleFactor: 2, buffer: markPng(32, mark) });
  return image;
};

type Plain = "startFocus" | "pause" | "resume" | "skip";

const skipLabel = (state: AppState) => {
  if (Engine.nextOnSkip(state) === "Break") return "Skip to break";
  return Engine.isBreak(state) ? "Skip break" : "Skip";
};

const labelOf = (state: AppState) => phaseLabel(displayPhase(state));

const tooltipFor = (state: AppState, now: number) => {
  if (!Engine.isActive(state)) return `Companion · ${labelOf(state)}`;
  const time = Engine.isCountUp(state)
    ? `${formatClock(Engine.elapsed(state, now) / 1000)} so far`
    : `${formatClock(Math.ceil(Engine.remaining(state, now) / 1000))} left`;
  return `Companion · ${labelOf(state)} · ${time}`;
};

const progressFor = (state: AppState, now: number) => {
  if (!Engine.isActive(state) || Engine.isCountUp(state))
    return { value: -1, mode: "none" } as const;
  return {
    value: Engine.fraction(state, now),
    mode: Engine.isPaused(state) ? "paused" : "normal",
  } as const;
};

export const runStatus = Effect.gen(function* () {
  const shell = yield* Shell;
  const data = yield* Data;
  const run = Effect.runForkWith(yield* Effect.context());
  const tray = yield* Effect.acquireRelease(
    Effect.sync(() => new Tray(imageFor({ tone: "brand", filled: 0 }))),
    (created) => Effect.sync(() => created.destroy()),
  );
  tray.on("click", () => run(shell.reveal));
  let markKey = "";
  let menuKey = "";

  const act = (name: Extract<IntentName, Plain>, state: AppState) => () =>
    run(data.run(name, null, expectOf(state)));

  const primary = (state: AppState): Electron.MenuItemConstructorOptions => {
    if (Engine.isRunning(state)) return { label: "Pause", click: act("pause", state) };
    if (Engine.isPaused(state)) return { label: "Resume", click: act("resume", state) };
    if (Engine.isAwaitingReview(state))
      return {
        label: "Rate last session",
        click: () => run(Effect.all([shell.reveal, shell.command({ kind: "review" })])),
      };
    return { label: "Start focus", click: act("startFocus", state) };
  };

  const menuFor = (state: AppState) =>
    Menu.buildFromTemplate([
      primary(state),
      { label: skipLabel(state), enabled: Engine.canSkip(state), click: act("skip", state) },
      { type: "separator" },
      { label: "Show window", click: () => run(shell.reveal) },
      { label: "Quit", click: () => shell.main.close() },
    ]);

  const refresh = (state: AppState, now: number) =>
    Effect.sync(() => {
      const mark = markFor(state, now);
      const nextMark = `${mark.tone}:${mark.filled}`;
      if (nextMark !== markKey) {
        markKey = nextMark;
        tray.setImage(imageFor(mark));
      }
      const nextMenu = JSON.stringify([
        labelOf(state),
        expectOf(state),
        Engine.currentPhase(state),
        Engine.nextOnSkip(state),
      ]);
      if (nextMenu !== menuKey) {
        menuKey = nextMenu;
        tray.setContextMenu(menuFor(state));
      }
      tray.setToolTip(tooltipFor(state, now));
      const progress = progressFor(state, now);
      if (!shell.main.isDestroyed())
        shell.main.setProgressBar(progress.value, { mode: progress.mode });
    });

  yield* data.changes.pipe(
    Stream.map((snapshot) => snapshot.state),
    moments,
    Stream.runForEach((state) =>
      Effect.flatMap(Clock.currentTimeMillis, (now) => refresh(state, now)),
    ),
    Effect.forkScoped,
  );
});
