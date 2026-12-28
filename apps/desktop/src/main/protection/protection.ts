import {
  type BlockedHit,
  type ForegroundWindow,
  isProtecting,
  matchBlocked,
} from "@pomodoro/core/blocking";
import { Watcher } from "@pomodoro/core/status";
import { activeTimer, currentTask } from "@pomodoro/core/timer";
import {
  Clock,
  Context,
  Duration,
  Effect,
  Layer,
  Option,
  Ref,
  Schema,
  Stream,
  SubscriptionRef,
} from "effect";
import { type SessionHit, channels } from "../../preload/api.ts";
import { Data } from "../db/data.ts";
import { Notifier } from "../system/notify.ts";
import { Shell } from "../windows/shell.ts";
import { foregroundWindows } from "./foreground.ts";

const repeatMs = 30_000;

const maxAttempts = 5;

const backoff = (attempt: number) => Duration.seconds(Math.min(60, 2 ** (attempt - 1)));

class WatcherEnded extends Schema.TaggedError<WatcherEnded, { readonly brand: unique symbol }>()(
  "WatcherEnded",
  {},
) {}

interface LastHit {
  readonly app: string;
  readonly at: number;
}

export interface ProtectionApi {
  readonly watcher: Effect.Effect<Watcher>;
  readonly changes: Stream.Stream<Watcher>;
}

const sameWatcher = (left: Watcher, right: Watcher) =>
  JSON.stringify(left) === JSON.stringify(right);

const reasonOf = (error: unknown) =>
  error instanceof WatcherEnded ? "The window watcher stopped" : String(error);

const make = Effect.gen(function* () {
  const data = yield* Data;
  const shell = yield* Shell;
  const notifier = yield* Notifier;
  const watcher = yield* SubscriptionRef.make<Watcher>(Watcher.cases.Off.make({}));
  const last = yield* Ref.make(Option.none<LastHit>());

  const become = (next: Watcher) =>
    SubscriptionRef.get(watcher).pipe(
      Effect.flatMap((current) =>
        sameWatcher(current, next) ? Effect.void : SubscriptionRef.set(watcher, next),
      ),
    );

  const react = (window: ForegroundWindow) =>
    Effect.gen(function* () {
      const { state } = yield* data.snapshot;
      const hit: BlockedHit | undefined = matchBlocked(window, state.settings.blocked);
      const timer = activeTimer(state);
      if (!hit || !timer || !isProtecting(state)) return;
      const now = yield* Clock.currentTimeMillis;
      const previous = yield* Ref.get(last);
      if (Option.exists(previous, (seen) => seen.app === hit.app && now - seen.at < repeatMs))
        return;
      yield* Ref.set(last, Option.some({ app: hit.app, at: now }));
      const sessionHit: SessionHit = { ...hit, startedAt: timer.startedAt };
      yield* shell.sendAll(channels.blocked, sessionHit);
      const task = currentTask(state);
      yield* notifier.show(
        {
          title: `${hit.app} is blocked while you focus`,
          body: task ? `Back to ${task.name}.` : "Back to your session.",
        },
        state.settings.quiet,
      );
      yield* shell.reveal;
      shell.main.flashFrame(true);
      yield* Effect.logInfo("Blocked an app during focus").pipe(
        Effect.annotateLogs({ app: hit.app }),
      );
    });

  const session = foregroundWindows.pipe(
    Stream.tap(() => become(Watcher.cases.Watching.make({}))),
    Stream.concat(Stream.fail(new WatcherEnded())),
  );

  const watch = (
    attempt: number,
  ): Stream.Stream<ForegroundWindow, never, Stream.Services<typeof foregroundWindows>> =>
    session.pipe(
      Stream.catch((error) =>
        Stream.unwrap(
          Effect.gen(function* () {
            const wasWatching = Watcher.guards.Watching(yield* SubscriptionRef.get(watcher));
            const next = wasWatching ? 1 : attempt + 1;
            yield* Effect.logWarning("The window watcher stopped", error).pipe(
              Effect.annotateLogs({ attempt: next }),
            );
            if (next > maxAttempts) {
              yield* become(Watcher.cases.Failed.make({ reason: reasonOf(error) }));
              return Stream.empty;
            }
            yield* become(Watcher.cases.Backoff.make({ attempt: next }));
            yield* Effect.sleep(backoff(next));
            return watch(next);
          }),
        ),
      ),
    );

  const idle = Stream.fromEffect(
    Ref.set(last, Option.none()).pipe(Effect.andThen(become(Watcher.cases.Off.make({})))),
  ).pipe(Stream.drain);

  const start = Stream.fromEffect(become(Watcher.cases.Starting.make({}))).pipe(
    Stream.drain,
    Stream.concat(Stream.suspend(() => watch(0))),
  );

  yield* data.changes.pipe(
    Stream.map((snapshot) => process.platform === "win32" && isProtecting(snapshot.state)),
    Stream.changes,
    Stream.switchMap((active) => (active ? start : idle)),
    Stream.runForEach(react),
    Effect.forkScoped,
  );

  yield* SubscriptionRef.changes(watcher).pipe(
    Stream.runForEach((state) => shell.sendAll(channels.protection, state)),
    Effect.forkScoped,
  );

  const api: ProtectionApi = {
    watcher: SubscriptionRef.get(watcher),
    changes: SubscriptionRef.changes(watcher),
  };
  return api;
});

export class Protection extends Context.Service<Protection, ProtectionApi>()(
  "companion/Protection",
) {
  static readonly layer = Layer.effect(Protection, make);
}
