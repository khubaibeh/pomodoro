import { isProtecting, matchBlocked } from "@pomodoro/core/blocking";
import type { ForegroundWindow } from "@pomodoro/core/blocking";
import { currentTask } from "@pomodoro/core/timer";
import { Clock, Effect, Option, Ref, Stream } from "effect";
import { Notification } from "electron";
import { channels } from "../../preload/api.ts";
import { Data } from "../db/data.ts";
import { Shell } from "../windows/shell.ts";
import { foregroundWindows } from "./foreground.ts";

const repeatMs = 30_000;

interface LastHit {
  readonly app: string;
  readonly at: number;
}

export const runProtection = Effect.gen(function* () {
  const data = yield* Data;
  const shell = yield* Shell;
  const last = yield* Ref.make(Option.none<LastHit>());

  const react = (window: ForegroundWindow) =>
    Effect.gen(function* () {
      const { state } = yield* data.snapshot;
      const hit = matchBlocked(window, state.settings.blocked);
      if (!hit || !isProtecting(state)) return;
      const now = yield* Clock.currentTimeMillis;
      const previous = yield* Ref.get(last);
      if (Option.exists(previous, (seen) => seen.app === hit.app && now - seen.at < repeatMs))
        return;
      yield* Ref.set(last, Option.some({ app: hit.app, at: now }));
      for (const open of yield* shell.windows) open.webContents.send(channels.blocked, hit);
      if (Notification.isSupported()) {
        const task = currentTask(state);
        new Notification({
          title: `${hit.app} is blocked while you focus`,
          body: task ? `Back to ${task.name}.` : "Back to your session.",
          silent: state.settings.quiet,
        }).show();
      }
      yield* shell.reveal;
      shell.main.flashFrame(true);
      yield* Effect.logInfo("Blocked an app during focus").pipe(
        Effect.annotateLogs({ app: hit.app }),
      );
    });

  yield* data.changes.pipe(
    Stream.map((snapshot) => process.platform === "win32" && isProtecting(snapshot.state)),
    Stream.changes,
    Stream.switchMap((active) =>
      active
        ? foregroundWindows
        : Stream.fromEffect(Ref.set(last, Option.none())).pipe(Stream.drain),
    ),
    Stream.runForEach(react),
    Effect.catchCause((cause) => Effect.logError("App blocking stopped", cause)),
    Effect.forkScoped,
  );
});
