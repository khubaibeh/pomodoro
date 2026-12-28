import {
  type Envelope,
  type Expect,
  type IntentInput,
  type IntentName,
  replay,
} from "@pomodoro/core/intent";
import { type AppState, initialState } from "@pomodoro/core/model";
import { keepsChanges } from "@pomodoro/core/status";
import * as Engine from "@pomodoro/core/timer";
import {
  Clock,
  Context,
  Duration,
  Effect,
  FiberHandle,
  Layer,
  Option,
  PubSub,
  Ref,
  Schedule,
  type Scope,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import { randomUUID } from "node:crypto";
import { DbError, type StateRejected } from "@pomodoro/db/database";
import type { Snapshot } from "../../preload/api.ts";
import { type DataPaths, type Opened, openData } from "./open.ts";

export interface Published {
  readonly snapshot: Snapshot;
  readonly origin: Option.Option<number>;
}

export interface Settled {
  readonly before: AppState;
  readonly after: AppState;
}

export interface Applied {
  readonly snapshot: Snapshot;
  readonly senderBehind: boolean;
}

export interface DataApi {
  readonly snapshot: Effect.Effect<Snapshot>;
  readonly changes: Stream.Stream<Snapshot>;
  readonly published: Stream.Stream<Published>;
  readonly settled: Effect.Effect<Stream.Stream<Settled>, never, Scope.Scope>;
  readonly keepSettled: Effect.Effect<void, never, Scope.Scope>;
  readonly apply: (envelope: Envelope, origin: number) => Effect.Effect<Applied>;
  readonly run: <N extends IntentName>(
    name: N,
    input: IntentInput<N>,
    expect: Expect | null,
  ) => Effect.Effect<boolean>;
  readonly replace: (state: AppState) => Effect.Effect<Snapshot>;
  readonly clear: Effect.Effect<Snapshot>;
}

const longestWait = Duration.seconds(1);

const refused = (error: StateRejected) =>
  Effect.logError("Refused to save a state that could not be loaded again", error);

const retryWrites = Schedule.min([Schedule.exponential("1 second"), Schedule.spaced("1 minute")]);

export const makeData = (opened: Opened) =>
  Effect.gen(function* () {
    const ref = yield* SubscriptionRef.make<Published>({
      snapshot: { state: opened.state, revision: 0, storage: opened.storage },
      origin: Option.none(),
    });
    const persisted = yield* Ref.make(opened.state);
    const settledHub = yield* PubSub.unbounded<Settled>();
    const retrying = yield* FiberHandle.make<void, never>();
    const lock = yield* Semaphore.make(1);
    const locked = Semaphore.withPermits(lock, 1);
    const current = Effect.map(SubscriptionRef.get(ref), (published) => published.snapshot);

    if (!keepsChanges(opened.storage))
      yield* Effect.logWarning("Changes stay in memory for this run").pipe(
        Effect.annotateLogs({ storage: opened.storage }),
      );

    const write = Effect.gen(function* () {
      const target = (yield* current).state;
      const saved = yield* Ref.get(persisted);
      if (saved === target) return;
      yield* opened.db.commit(saved, target);
      yield* Ref.set(persisted, target);
    });

    const keepTrying = Effect.sleep("1 second").pipe(
      Effect.andThen(
        write.pipe(
          locked,
          Effect.tapError((error) => Effect.logWarning("Still could not save the changes", error)),
          Effect.retry({ schedule: retryWrites, while: (error) => error instanceof DbError }),
        ),
      ),
      Effect.andThen(Effect.logInfo("Saved the changes that were waiting")),
      Effect.catchTags({
        DbError: (error) => Effect.logError("Gave up saving the changes", error),
        StateRejected: refused,
      }),
    );

    const persist = keepsChanges(opened.storage)
      ? write.pipe(
          Effect.catchTags({
            DbError: (error) =>
              Effect.logError(
                "Could not save a change, so it stays in memory and retries",
                error,
              ).pipe(
                Effect.andThen(FiberHandle.run(retrying, keepTrying, { onlyIfMissing: true })),
                Effect.asVoid,
              ),
            StateRejected: refused,
          }),
        )
      : Effect.void;

    const commit = (base: Snapshot, state: AppState, origin: Option.Option<number>) =>
      opened.db.check(state).pipe(
        Effect.andThen(
          SubscriptionRef.set(ref, {
            snapshot: { state, revision: base.revision + 1, storage: base.storage },
            origin,
          }),
        ),
        Effect.andThen(persist),
        Effect.as(true),
        Effect.catchTag("StateRejected", (error) =>
          Effect.logError("Refused a change that could not be loaded again", error).pipe(
            Effect.as(false),
          ),
        ),
      );

    const announce = (before: AppState, after: AppState) =>
      before === after ? Effect.void : PubSub.publish(settledHub, { before, after });

    const step = (envelope: Envelope, origin: Option.Option<number>) =>
      Effect.gen(function* () {
        const base = yield* current;
        const replayed = replay(base.state, envelope, randomUUID);
        const committed =
          replayed.state !== base.state && (yield* commit(base, replayed.state, origin));
        if (committed) yield* announce(base.state, replayed.settled);
        const applied: Applied = {
          snapshot: yield* current,
          senderBehind: !replayed.accepted || !committed || envelope.revision !== base.revision,
        };
        return applied;
      }).pipe(locked, Effect.uninterruptible);

    const run = <N extends IntentName>(name: N, input: IntentInput<N>, expect: Expect | null) =>
      Effect.gen(function* () {
        const now = yield* Clock.currentTimeMillis;
        const base = yield* current;
        const applied = yield* step(
          { name, input, expect, now, ids: [], revision: base.revision },
          Option.none(),
        );
        return !applied.senderBehind;
      });

    const settleNow = Effect.gen(function* () {
      const base = yield* current;
      const now = yield* Clock.currentTimeMillis;
      const after = Engine.settle(base.state, { now, newId: randomUUID });
      if (after === base.state) return;
      if (yield* commit(base, after, Option.none())) yield* announce(base.state, after);
    }).pipe(locked, Effect.uninterruptible);

    const waitUntil = (due: number): Effect.Effect<void> =>
      Effect.flatMap(Clock.currentTimeMillis, (now) =>
        now >= due
          ? Effect.void
          : Effect.sleep(Duration.min(Duration.millis(due - now), longestWait)).pipe(
              Effect.andThen(Effect.suspend(() => waitUntil(due))),
            ),
      );

    const keepSettled = SubscriptionRef.changes(ref).pipe(
      Stream.map((published) => Engine.dueAt(published.snapshot.state)),
      Stream.changes,
      Stream.switchMap((due) =>
        due === undefined
          ? Stream.empty
          : Stream.fromEffect(waitUntil(due).pipe(Effect.andThen(settleNow))),
      ),
      Stream.runDrain,
      Effect.forkScoped,
      Effect.asVoid,
    );

    const replace = (state: AppState) =>
      Effect.gen(function* () {
        const base = yield* current;
        if (state !== base.state) yield* commit(base, state, Option.none());
        return yield* current;
      }).pipe(locked, Effect.uninterruptible);

    const api: DataApi = {
      snapshot: current,
      changes: SubscriptionRef.changes(ref).pipe(Stream.map((published) => published.snapshot)),
      published: SubscriptionRef.changes(ref),
      settled: Effect.map(PubSub.subscribe(settledHub), Stream.fromSubscription),
      keepSettled,
      apply: (envelope, origin) => step(envelope, Option.some(origin)),
      run,
      replace,
      clear: replace(initialState),
    };
    return api;
  });

export class Data extends Context.Service<Data, DataApi>()("companion/Data") {
  static readonly layer = (paths: DataPaths, fallback: Effect.Effect<AppState>) =>
    Layer.effect(Data, Effect.flatMap(openData(paths, fallback), makeData));
}
