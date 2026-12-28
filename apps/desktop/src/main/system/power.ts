import { Clock, Effect, Stream } from "effect";
import { powerMonitor } from "electron";
import { Shell } from "../windows/shell.ts";
import { subscribe } from "./events.ts";

export const pauseOnSuspend = Effect.gen(function* () {
  const shell = yield* Shell;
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
      Clock.currentTimeMillis.pipe(
        Effect.flatMap((at) => shell.command({ kind: "pauseFocus", at })),
      ),
    ),
    Effect.forkScoped,
  );
});
