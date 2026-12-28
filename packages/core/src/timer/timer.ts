import {
  type ActiveTimer,
  type AppState,
  type Mode,
  type Phase,
  type Preset,
  type PresetId,
  type SessionRecord,
  type Stars,
  type Task,
  idleTimer,
  minute,
  SessionId,
  Timer,
} from "../model/model.ts";

export interface Env {
  readonly now: number;
  readonly newId: () => string;
}

export type Ending = "Completed" | "Ended early" | "Skipped";

const hour = 60 * minute;

export const fastSpeed = 60;

export const currentPreset = (state: AppState): Preset =>
  state.presets.find((preset) => preset.id === state.presetId) ?? state.presets[0];

export const currentTask = (state: AppState): Task | undefined =>
  state.tasks.find((task) => task.id === state.taskId);

export const speed = (state: AppState): number => (state.settings.fast ? fastSpeed : 1);

export const activeTimer = (state: AppState): ActiveTimer | undefined =>
  Timer.guards.Idle(state.timer) ? undefined : state.timer;

export const currentPhase = (state: AppState): Phase | undefined => activeTimer(state)?.phase;

export const isRunning = (state: AppState): boolean => Timer.guards.Running(state.timer);

export const isPaused = (state: AppState): boolean => Timer.guards.Paused(state.timer);

export const isActive = (state: AppState): boolean => !Timer.guards.Idle(state.timer);

export const isBreak = (state: AppState): boolean => currentPhase(state) === "Break";

export const isCountUp = (state: AppState): boolean =>
  (state.mode === "Flow" || state.mode === "Stopwatch") && !isBreak(state);

export const elapsed = (state: AppState, now: number): number =>
  Timer.match(state.timer, {
    Idle: () => 0,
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

export const roundNo = (state: AppState): number => (state.round % currentPreset(state).every) + 1;

const longDue = (state: AppState): boolean =>
  state.round > 0 && state.round % currentPreset(state).every === 0;

export const isLong = (state: AppState): boolean => isBreak(state) && longDue(state);

export const nextRest = (state: AppState): number =>
  longDue(state) ? currentPreset(state).long : currentPreset(state).rest;

const begin = (state: AppState, phase: Phase, at: number, target: number): AppState => ({
  ...state,
  timer: Timer.cases.Running.make({ phase, startedAt: at, since: at, banked: 0, target }),
  notice: null,
  review: null,
});

export const startFocus = (state: AppState, env: Env): AppState =>
  isActive(state) ? state : begin(state, "Focus", env.now, currentPreset(state).work * minute);

export const startBreak = (state: AppState, env: Env, minutes?: number): AppState =>
  isActive(state)
    ? state
    : begin(state, "Break", env.now, Math.max(1, minutes ?? nextRest(state)) * minute);

export const pause = (state: AppState, env: Env): AppState =>
  Timer.guards.Running(state.timer)
    ? {
        ...state,
        timer: Timer.cases.Paused.make({
          phase: state.timer.phase,
          startedAt: state.timer.startedAt,
          target: state.timer.target,
          banked: elapsed(state, env.now),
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
        }),
      }
    : state;

export const addTime = (state: AppState, minutes: number): AppState => {
  const timer = activeTimer(state);
  return timer && minutes > 0
    ? { ...state, timer: { ...timer, target: timer.target + minutes * minute } }
    : state;
};

const record = (state: AppState, row: SessionRecord): AppState => ({
  ...state,
  log: [row, ...state.log],
  round: row.status === "Completed" && row.mode === "Pomodoro" ? state.round + 1 : state.round,
  review: row.status === "Skipped" ? null : row.id,
});

const finish = (state: AppState, env: Env, ending: Ending): AppState => {
  const timer = activeTimer(state);
  if (!timer) return state;
  const preset = currentPreset(state);
  const countUp = isCountUp(state);
  const hit = ending === "Completed" && !countUp;
  const end =
    hit && Timer.guards.Running(timer)
      ? timer.since + (timer.target - timer.banked) / speed(state)
      : env.now;
  const idle: AppState = { ...state, timer: idleTimer };
  const settled: AppState =
    timer.phase === "Break"
      ? { ...idle, notice: ending === "Completed" ? "BreakOver" : null }
      : record(idle, {
          id: SessionId.make(env.newId()),
          taskId: state.taskId,
          start: timer.startedAt,
          end,
          ms: hit ? timer.target : elapsed(state, env.now),
          status: ending,
          planned: countUp ? 0 : timer.target,
          stars: 0,
          note: "",
          mode: state.mode,
          fast: state.settings.fast,
        });
  if (!(preset.auto && state.mode === "Pomodoro" && ending === "Completed")) return settled;
  return timer.phase === "Break"
    ? begin(settled, "Focus", end, preset.work * minute)
    : begin(settled, "Break", end, nextRest(settled) * minute);
};

export const complete = (state: AppState, env: Env): AppState => finish(state, env, "Completed");

export const endEarly = (state: AppState, env: Env): AppState =>
  finish(state, env, isCountUp(state) ? "Completed" : "Ended early");

export const skip = (state: AppState, env: Env): AppState =>
  isBreak(state) ? finish(state, env, "Skipped") : startBreak(finish(state, env, "Skipped"), env);

export const isDue = (state: AppState, now: number): boolean =>
  isRunning(state) && !isCountUp(state) && remaining(state, now) === 0;

export const settle = (state: AppState, env: Env): AppState => {
  let next = state;
  while (isDue(next, env.now)) next = complete(next, env);
  return next;
};

export const setMode = (state: AppState, mode: Mode): AppState =>
  isActive(state) ? state : { ...state, mode, notice: null };

export const choosePreset = (state: AppState, presetId: PresetId): AppState =>
  state.presets.some((preset) => preset.id === presetId) ? { ...state, presetId, round: 0 } : state;

export const setFast = (state: AppState, env: Env, fast: boolean): AppState => ({
  ...state,
  timer: Timer.guards.Running(state.timer)
    ? { ...state.timer, banked: elapsed(state, env.now), since: env.now }
    : state.timer,
  settings: { ...state.settings, fast },
});

export const clampStars = (stars: number): Stars => Math.min(5, Math.max(0, Math.round(stars)));

export const saveReview = (state: AppState, stars: number, note: string): AppState =>
  state.review === null
    ? state
    : {
        ...state,
        review: null,
        log: state.log.map((row) =>
          row.id === state.review
            ? { ...row, stars: clampStars(stars), note: note.trim().slice(0, 2000) }
            : row,
        ),
      };

export const dismissNotice = (state: AppState): AppState => ({ ...state, notice: null });
