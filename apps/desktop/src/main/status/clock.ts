import type { AppState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Stream } from "effect";

const tick = "1 second";

export const moments = (states: Stream.Stream<AppState>) =>
  states.pipe(
    Stream.switchMap((state) =>
      Engine.isRunning(state)
        ? Stream.concat(Stream.make(state), Stream.tick(tick).pipe(Stream.as(state)))
        : Stream.make(state),
    ),
  );
