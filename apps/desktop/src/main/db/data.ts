import { type Envelope, type Role, replay } from "@pomodoro/core/intent";
import { type AppState, initialState } from "@pomodoro/core/model";
import { Context, Effect, Layer, Semaphore, type Stream, SubscriptionRef } from "effect";
import { randomUUID } from "node:crypto";
import type { Snapshot } from "../../preload/api.ts";
import { type DataPaths, openData } from "./open.ts";

export interface Applied {
  readonly snapshot: Snapshot;
  readonly changed: boolean;
  readonly senderBehind: boolean;
}

export interface DataApi {
  readonly snapshot: Effect.Effect<Snapshot>;
  readonly changes: Stream.Stream<Snapshot>;
  readonly apply: (envelope: Envelope, role: Role) => Effect.Effect<Applied>;
  readonly replace: (state: AppState) => Effect.Effect<Snapshot>;
  readonly clear: Effect.Effect<Snapshot>;
}

const make = (paths: DataPaths, fallback: Effect.Effect<AppState>) =>
  Effect.gen(function* () {
    const opened = yield* openData(paths, fallback);
    const ref = yield* SubscriptionRef.make<Snapshot>({ state: opened.state, revision: 0 });
    const lock = yield* Semaphore.make(1);
    let warned = false;

    const save = (before: AppState, after: AppState) => {
      if (opened.access === "write")
        return opened.db.commit(before, after).pipe(
          Effect.as(true),
          Effect.catchCause((cause) =>
            Effect.logError("Could not save a change", cause).pipe(Effect.as(false)),
          ),
        );
      if (warned) return Effect.succeed(true);
      warned = true;
      return Effect.logWarning("The database is read-only, so changes stay in memory").pipe(
        Effect.as(true),
      );
    };

    const advance = (base: Snapshot, state: AppState) =>
      SubscriptionRef.set(ref, { state, revision: base.revision + 1 });

    const apply = (envelope: Envelope, role: Role) =>
      Effect.gen(function* () {
        const base = yield* SubscriptionRef.get(ref);
        const after = replay(base.state, envelope, role, randomUUID);
        const saved = after !== base.state && (yield* save(base.state, after));
        if (saved) yield* advance(base, after);
        const applied: Applied = {
          snapshot: yield* SubscriptionRef.get(ref),
          changed: saved,
          senderBehind: !saved || envelope.revision !== base.revision,
        };
        return applied;
      }).pipe(Semaphore.withPermits(lock, 1));

    const replace = (state: AppState) =>
      Effect.gen(function* () {
        const base = yield* SubscriptionRef.get(ref);
        if (opened.access === "write") {
          const saved = yield* opened.db.replace(state).pipe(
            Effect.as(true),
            Effect.catchCause((cause) =>
              Effect.logError("Could not replace the data", cause).pipe(Effect.as(false)),
            ),
          );
          if (!saved) return base;
        }
        yield* advance(base, state);
        return yield* SubscriptionRef.get(ref);
      }).pipe(Semaphore.withPermits(lock, 1));

    const api: DataApi = {
      snapshot: SubscriptionRef.get(ref),
      changes: SubscriptionRef.changes(ref),
      apply,
      replace,
      clear: replace(initialState),
    };
    return api;
  });

export class Data extends Context.Service<Data, DataApi>()("companion/Data") {
  static readonly layer = (paths: DataPaths, fallback: Effect.Effect<AppState>) =>
    Layer.effect(Data, make(paths, fallback));
}
