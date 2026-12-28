import type { AppState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Context, Effect, Layer, Stream } from "effect";
import { Notification } from "electron";
import { Data, type Settled } from "../db/data.ts";
import { Shell } from "../windows/shell.ts";

export interface Notice {
  readonly title: string;
  readonly body: string;
}

export interface NotifierApi {
  readonly show: (notice: Notice, silent: boolean) => Effect.Effect<void>;
}

export const noticeFor = ({ before }: Settled): Notice => {
  if (Engine.isBreak(before)) return { title: "Break over", body: "Ready for the next round?" };
  const task = Engine.currentTask(before);
  return {
    title: "Focus complete",
    body: task ? `${task.name} is done for this round. Time for a break.` : "Time for a break.",
  };
};

const keptNotices = 8;

const quiet = (state: AppState) => state.settings.quiet;

const make = Effect.gen(function* () {
  const shell = yield* Shell;
  const run = Effect.runForkWith(yield* Effect.context());
  const live = new Set<Notification>();
  yield* Effect.addFinalizer(() =>
    Effect.sync(() => {
      for (const shown of live) shown.close();
      live.clear();
    }),
  );

  const show = (notice: Notice, silent: boolean) =>
    Effect.sync(() => {
      if (!Notification.isSupported()) return;
      const shown = new Notification({ ...notice, silent });
      const forget = () => live.delete(shown);
      shown.on("click", () => {
        forget();
        run(shell.reveal);
      });
      shown.on("close", forget);
      live.add(shown);
      for (const old of live) {
        if (live.size <= keptNotices) break;
        live.delete(old);
      }
      shown.show();
    });

  const notifier: NotifierApi = { show };
  return notifier;
});

export class Notifier extends Context.Service<Notifier, NotifierApi>()("companion/Notifier") {
  static readonly layer = Layer.effect(Notifier, make);
}

export const announceSettles = Effect.gen(function* () {
  const data = yield* Data;
  const shell = yield* Shell;
  const notifier = yield* Notifier;
  const settled = yield* data.settled;
  yield* settled.pipe(
    Stream.runForEach((change) =>
      Effect.gen(function* () {
        const silent = quiet(change.after);
        yield* notifier.show(noticeFor(change), silent);
        if (!silent) yield* shell.command({ kind: "chime" });
      }),
    ),
    Effect.forkScoped,
  );
});
