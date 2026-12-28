import {
  type ActiveTimer,
  type AppState,
  type Mode,
  type Phase,
  type Plan,
  type Preset,
  type PresetId,
  type SessionRecord,
  type Stars,
  type Task,
  breakOverTimer,
  minute,
  readyTimer,
  SessionId,
  Timer,
} from "../model/model.ts";
import { modeTraits } from "./modes.ts";

export interface Env {
  readonly now: number;
  readonly newId: () => string;
}

export type Ending = "Completed" | "Ended early" | "Skipped";

const hour = 60 * minute;

export const fastSpeed = 60;

export const currentPreset = (state: AppState): Preset =>
  state.presets.find((preset) => preset.id === state.presetId) ?? state.presets[0];

export const planOf = (preset: Preset): Plan => ({
  work: preset.work,
  rest: preset.rest,
  long: preset.long,
  every: preset.every,
  auto: preset.auto,
});

export const currentTask = (state: AppState): Task | undefined =>
  state.tasks.find((task) => task.id === state.taskId);

export const speed = (state: AppState): number => (state.settings.fast ? fastSpeed : 1);

export const activeTimer = (state: AppState): ActiveTimer | undefined =>
  Timer.guards.Running(state.timer) || Timer.guards.Paused(state.timer) ? state.timer : undefined;

export const currentPlan = (state: AppState): Plan =>
  activeTimer(state)?.plan ?? planOf(currentPreset(state));

export const currentPhase = (state: AppState): Phase | undefined => activeTimer(state)?.phase;

export const isRunning = (state: AppState): boolean => Timer.guards.Running(state.timer);

export const isPaused = (state: AppState): boolean => Timer.guards.Paused(state.timer);

export const isActive = (state: AppState): boolean => activeTimer(state) !== undefined;

export const isBreak = (state: AppState): boolean => currentPhase(state) === "Break";

export const isAwaitingReview = (state: AppState): boolean =>
  Timer.guards.AwaitingReview(state.timer);

export const isBreakOver = (state: AppState): boolean => Timer.guards.BreakOver(state.timer);

export const reviewId = (state: AppState): SessionId | undefined =>
  Timer.guards.AwaitingReview(state.timer) ? state.timer.id : undefined;

export const isCountUp = (state: AppState): boolean =>
  modeTraits[state.mode].countUp && !isBreak(state);

export const elapsed = (state: AppState, now: number): number =>
  Timer.match(state.timer, {
    Ready: () => 0,
    AwaitingReview: () => 0,
    BreakOver: () => 0,
    Paused: (timer) => timer.banked,
    Running: (timer) => timer.banked + Math.max(0, now - timer.since) * speed(state),
  });

export const total = (state: AppState): number =>
  activeTimer(state)?.target ?? currentPreset(state).work * minute;

export const remaining = (state: AppState, now: number): number =>
  Math.max(0, total(state) - elapsed(state, now));

export const fraction = (state: AppState, now: number): number =>
  isCountUp(state)
    ? (elapsed(state, now) % hour) / hour
    : Math.min(1, elapsed(state, now) / Math.max(1, total(state)));

export const roundNo = (state: AppState): number => (state.round % currentPlan(state).every) + 1;

const longDue = (round: number, plan: Plan): boolean => round > 0 && round % plan.every === 0;

export const isLong = (state: AppState): boolean =>
  isBreak(state) && longDue(state.round, currentPlan(state));

const restOf = (round: number, plan: Plan): number =>
  longDue(round, plan) ? plan.long : plan.rest;

export const nextRest = (state: AppState): number => restOf(state.round, currentPlan(state));

export const dueAt = (state: AppState): number | undefined =>
  Timer.guards.Running(state.timer) && !isCountUp(state)
    ? state.timer.since + (state.timer.target - state.timer.banked) / speed(state)
    : undefined;

const begin = (
  state: AppState,
  phase: Phase,
  at: number,
  plan: Plan,
  minutes: number,
): AppState => ({
  ...state,
  timer: Timer.cases.Running.make({
    phase,
    startedAt: at,
    since: at,
    banked: 0,
    target: Math.max(1, minutes) * minute,
    plan,
  }),
});

const canBegin = (state: AppState): boolean =>
  Timer.guards.Ready(state.timer) || Timer.guards.BreakOver(state.timer);

export const startFocus = (state: AppState, env: Env): AppState => {
  if (!canBegin(state)) return state;
  const plan = planOf(currentPreset(state));
  return begin(state, "Focus", env.now, plan, plan.work);
};

export const startBreak = (state: AppState, env: Env, minutes?: number): AppState => {
  if (!canBegin(state)) return state;
  const plan = planOf(currentPreset(state));
  return begin(state, "Break", env.now, plan, minutes ?? restOf(state.round, plan));
};

export const discardReview = (state: AppState): AppState =>
  isAwaitingReview(state) ? { ...state, timer: readyTimer } : state;

const capped = (state: AppState, timer: ActiveTimer, now: number): number => {
  const spent = elapsed(state, now);
  return isCountUp(state) ? spent : Math.min(timer.target, spent);
};

export const pause = (state: AppState, env: Env): AppState =>
  Timer.guards.Running(state.timer)
    ? {
        ...state,
        timer: Timer.cases.Paused.make({
          phase: state.timer.phase,
          startedAt: state.timer.startedAt,
          target: state.timer.target,
          banked: capped(state, state.timer, env.now),
          plan: state.timer.plan,
        }),
      }
    : state;

export const resume = (state: AppState, env: Env): AppState =>
  Timer.guards.Paused(state.timer)
    ? {
        ...state,
        timer: Timer.cases.Running.make({
          phase: state.timer.phase,
          startedAt: state.timer.startedAt,
          target: state.timer.target,
          banked: state.timer.banked,
          since: env.now,
          plan: state.timer.plan,
        }),
      }
    : state;

export const addTime = (state: AppState, minutes: number): AppState => {
  const timer = activeTimer(state);
  return timer && minutes > 0 && !isCountUp(state)
    ? { ...state, timer: { ...timer, target: timer.target + minutes * minute } }
    : state;
};

const record = (state: AppState, row: SessionRecord): AppState => ({
  ...state,
  log: [row, ...state.log],
  round:
    row.status === "Completed" && row.mode !== null && modeTraits[row.mode].rounds
      ? state.round + 1
      : state.round,
  timer: row.status === "Skipped" ? readyTimer : Timer.cases.AwaitingReview.make({ id: row.id }),
});

const finish = (state: AppState, env: Env, ending: Ending): AppState => {
  const timer = activeTimer(state);
  if (!timer) return state;
  const { plan } = timer;
  const countUp = isCountUp(state);
  const hit = ending === "Completed" && !countUp;
  const end =
    hit && Timer.guards.Running(timer)
      ? timer.since + (timer.target - timer.banked) / speed(state)
      : env.now;
  const settled: AppState =
    timer.phase === "Break"
      ? { ...state, timer: ending === "Completed" ? breakOverTimer : readyTimer }
      : record(state, {
          id: SessionId.make(env.newId()),
          taskId: state.taskId,
          start: timer.startedAt,
          end,
          ms: hit ? timer.target : capped(state, timer, env.now),
          status: ending,
          planned: countUp ? 0 : timer.target,
          stars: 0,
          note: "",
          mode: state.mode,
          fast: state.settings.fast,
        });
  if (!(plan.auto && modeTraits[state.mode].autoStart && ending === "Completed")) return settled;
  return timer.phase === "Break"
    ? begin(settled, "Focus", end, plan, plan.work)
    : begin(settled, "Break", end, plan, restOf(settled.round, plan));
};

export const complete = (state: AppState, env: Env): AppState => finish(state, env, "Completed");

export const endEarly = (state: AppState, env: Env): AppState =>
  finish(state, env, isCountUp(state) ? "Completed" : "Ended early");

export type SkipNext = "Break" | "Ready";

export const nextOnSkip = (state: AppState): SkipNext | undefined => {
  const timer = activeTimer(state);
  if (!timer) return undefined;
  if (timer.phase === "Break") return "Ready";
  const traits = modeTraits[state.mode];
  if (!traits.canSkip) return undefined;
  return traits.breakAfter ? "Break" : "Ready";
};

export const canSkip = (state: AppState): boolean => nextOnSkip(state) !== undefined;

export const skip = (state: AppState, env: Env): AppState => {
  const next = nextOnSkip(state);
  const timer = activeTimer(state);
  if (next === undefined || !timer) return state;
  const skipped = finish(state, env, "Skipped");
  return next === "Break"
    ? begin(skipped, "Break", env.now, timer.plan, restOf(skipped.round, timer.plan))
    : skipped;
};

export const isDue = (state: AppState, now: number): boolean => {
  const due = dueAt(state);
  return due !== undefined && now >= due;
};

export const settle = (state: AppState, env: Env): AppState => {
  let next = state;
  while (isDue(next, env.now)) next = complete(next, env);
  return next;
};

export const setMode = (state: AppState, mode: Mode): AppState =>
  isActive(state) || state.mode === mode
    ? state
    : { ...state, mode, timer: isBreakOver(state) ? readyTimer : state.timer };

export const choosePreset = (state: AppState, presetId: PresetId): AppState =>
  isActive(state) ||
  state.presetId === presetId ||
  !state.presets.some((preset) => preset.id === presetId)
    ? state
    : { ...state, presetId, round: 0 };

export const setFast = (state: AppState, env: Env, fast: boolean): AppState =>
  state.settings.fast === fast
    ? state
    : {
        ...state,
        timer: Timer.guards.Running(state.timer)
          ? { ...state.timer, banked: capped(state, state.timer, env.now), since: env.now }
          : state.timer,
        settings: { ...state.settings, fast },
      };

export const clampStars = (stars: number): Stars => Math.min(5, Math.max(0, Math.round(stars)));

export const saveReview = (state: AppState, stars: number, note: string): AppState => {
  const id = reviewId(state);
  return id === undefined
    ? state
    : {
        ...state,
        timer: readyTimer,
        log: state.log.map((row) =>
          row.id === id
            ? { ...row, stars: clampStars(stars), note: note.trim().slice(0, 2000) }
            : row,
        ),
      };
};

export const dismissNotice = (state: AppState): AppState =>
  isBreakOver(state) ? { ...state, timer: readyTimer } : state;
