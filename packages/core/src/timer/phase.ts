import { Data } from "effect";
import type { AppState, CountUpMode, Phase, SessionId } from "../model/model.ts";
import { Timer } from "../model/model.ts";
import { isCountUpMode } from "./modes.ts";
import { isLong } from "./timer.ts";

export type RunPhase = Data.TaggedEnum<{
  Focusing: {};
  Flow: { readonly mode: CountUpMode };
  ShortBreak: {};
  LongBreak: {};
}>;

export type DisplayPhase = Data.TaggedEnum<{
  Ready: {};
  BreakOver: {};
  AwaitingReview: { readonly id: SessionId };
  Focusing: {};
  Flow: { readonly mode: CountUpMode };
  ShortBreak: {};
  LongBreak: {};
  Paused: { readonly of: RunPhase };
}>;

export const DisplayPhase = Data.taggedEnum<DisplayPhase>();

const runPhase = (state: AppState, phase: Phase): RunPhase => {
  if (phase === "Break")
    return isLong(state) ? DisplayPhase.LongBreak() : DisplayPhase.ShortBreak();
  return isCountUpMode(state.mode)
    ? DisplayPhase.Flow({ mode: state.mode })
    : DisplayPhase.Focusing();
};

export const displayPhase = (state: AppState): DisplayPhase =>
  Timer.match(state.timer, {
    Ready: () => DisplayPhase.Ready(),
    BreakOver: () => DisplayPhase.BreakOver(),
    AwaitingReview: (timer) => DisplayPhase.AwaitingReview({ id: timer.id }),
    Running: (timer) => runPhase(state, timer.phase),
    Paused: (timer) => DisplayPhase.Paused({ of: runPhase(state, timer.phase) }),
  });

export const phaseLabel: (phase: DisplayPhase) => string = DisplayPhase.$match({
  Ready: () => "Ready",
  BreakOver: () => "Break over",
  AwaitingReview: () => "Session complete",
  Paused: () => "Paused",
  Focusing: () => "Focusing",
  Flow: ({ mode }) => mode,
  ShortBreak: () => "Short break",
  LongBreak: () => "Long break",
});
