import { Effect, Queue, Stream } from "effect";

export const subscribe = <A>(register: (emit: (value: A) => void) => () => void) =>
  Effect.gen(function* () {
    const queue = yield* Queue.unbounded<A>();
    yield* Effect.acquireRelease(
      Effect.sync(() => register((value) => Queue.offerUnsafe(queue, value))),
      (unregister) => Effect.sync(unregister),
    );
    return Stream.fromQueue(queue);
  });
