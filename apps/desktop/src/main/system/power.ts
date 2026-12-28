import { expectOf } from "@pomodoro/core/intent";
import { Clock, Effect, Stream } from "effect";
import { powerMonitor } from "electron";
import { Data } from "../db/data.ts";
import { subscribe } from "./events.ts";

export const pauseOnSuspend = Effect.gen(function* () {
  const data = yield* Data;
  const away = yield* subscribe<void>((emit) => {
    const leave = () => emit(undefined);
    powerMonitor.on("suspend", leave);
    powerMonitor.on("lock-screen", leave);
    return () => {
      powerMonitor.off("suspend", leave);
      powerMonitor.off("lock-screen", leave);
    };
  });
  yield* away.pipe(
    Stream.runForEach(() =>
      Effect.gen(function* () {
        const at = yield* Clock.currentTimeMillis;
        const { state } = yield* data.snapshot;
        yield* data.run("pauseFocus", at, expectOf(state));
      }),
    ),
    Effect.forkScoped,
  );
});
