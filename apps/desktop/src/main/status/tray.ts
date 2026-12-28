import { formatClock } from "@pomodoro/core/format";
import type { AppState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Clock, Effect, Stream } from "effect";
import { Menu, nativeImage, Tray } from "electron";
import type { ShellCommand } from "../../preload/api.ts";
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

const phaseLabel = (state: AppState) => {
  if (!Engine.isActive(state)) return "Ready";
  if (Engine.isPaused(state)) return "Paused";
  if (Engine.isBreak(state)) return Engine.isLong(state) ? "Long break" : "Short break";
  return Engine.isCountUp(state) ? state.mode : "Focusing";
};

const tooltipFor = (state: AppState, now: number) => {
  if (!Engine.isActive(state)) return "Companion · Ready";
  const time = Engine.isCountUp(state)
    ? `${formatClock(Engine.elapsed(state, now) / 1000)} so far`
    : `${formatClock(Math.ceil(Engine.remaining(state, now) / 1000))} left`;
  return `Companion · ${phaseLabel(state)} · ${time}`;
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

  const send = (command: ShellCommand) => () => run(shell.command(command));

  const menuFor = (state: AppState) =>
    Menu.buildFromTemplate([
      Engine.isActive(state)
        ? { label: Engine.isRunning(state) ? "Pause" : "Resume", click: send({ kind: "toggle" }) }
        : { label: "Start focus", click: send({ kind: "start" }) },
      {
        label: Engine.isBreak(state) ? "Skip break" : "Skip",
        enabled: Engine.isActive(state),
        click: send({ kind: "skip" }),
      },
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
      const nextMenu = `${Engine.isActive(state)}:${Engine.isRunning(state)}:${Engine.currentPhase(state)}`;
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
      Effect.gen(function* () {
        const now = yield* Clock.currentTimeMillis;
        yield* refresh(state, now);
        if (Engine.isDue(state, now)) yield* shell.command({ kind: "settle" });
      }),
    ),
    Effect.forkScoped,
  );
});
