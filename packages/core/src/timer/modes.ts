import type { CountUpMode, Mode } from "../model/model.ts";

export interface ModeTraits {
  readonly countUp: boolean;
  readonly rounds: boolean;
  readonly autoStart: boolean;
  readonly breakAfter: boolean;
  readonly canSkip: boolean;
}

export const modeTraits: { readonly [M in Mode]: ModeTraits } = {
  Pomodoro: { countUp: false, rounds: true, autoStart: true, breakAfter: true, canSkip: true },
  Flow: { countUp: true, rounds: false, autoStart: false, breakAfter: false, canSkip: false },
  Countdown: { countUp: false, rounds: false, autoStart: false, breakAfter: false, canSkip: false },
  Stopwatch: { countUp: true, rounds: false, autoStart: false, breakAfter: false, canSkip: false },
};

export const isCountUpMode = (mode: Mode): mode is CountUpMode => modeTraits[mode].countUp;
