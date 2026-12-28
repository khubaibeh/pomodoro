import {
  type AppState,
  DayKey,
  Millis,
  Mode,
  Pet,
  Phase,
  PresetId,
  Rating,
  SessionId,
  type Settings,
  TaskId,
  Timer,
  Volume,
} from "@pomodoro/core/model";
import { Effect, Schema } from "effect";
import { timerKinds } from "./schema/tables.ts";

export const RatingRow = Schema.Struct({ day: DayKey, stars: Rating });

export const SettingsRow = Schema.Struct({
  dark: Schema.Boolean,
  quiet: Schema.Boolean,
  fast: Schema.Boolean,
  rain: Volume,
  cafe: Volume,
  brown: Volume,
  social: Schema.Boolean,
  shorts: Schema.Boolean,
  messages: Schema.Boolean,
  goal: Schema.Int,
  paired: Schema.Boolean,
  owned: Schema.Boolean,
  soundFocusOnly: Schema.Boolean,
});
export type SettingsRow = typeof SettingsRow.Type;

export const CompanionRow = Schema.Struct({ pet: Pet, celebratedStage: Schema.Int });
export type CompanionRow = typeof CompanionRow.Type;

export const TimerRow = Schema.Struct({
  kind: Schema.Literals(timerKinds),
  phase: Schema.NullOr(Phase),
  startedAt: Schema.NullOr(Millis),
  target: Schema.NullOr(Millis),
  banked: Schema.NullOr(Millis),
  since: Schema.NullOr(Millis),
  planWork: Schema.NullOr(Schema.Int),
  planRest: Schema.NullOr(Schema.Int),
  planLong: Schema.NullOr(Schema.Int),
  planEvery: Schema.NullOr(Schema.Int),
  planAuto: Schema.NullOr(Schema.Boolean),
  taskId: Schema.NullOr(TaskId),
  presetId: PresetId,
  mode: Mode,
  round: Schema.Int,
  review: Schema.NullOr(SessionId),
});
export type TimerRow = typeof TimerRow.Type;

export type Progress = Pick<AppState, "timer" | "taskId" | "presetId" | "mode" | "round">;

export const progressOf = (state: AppState): Progress => ({
  timer: state.timer,
  taskId: state.taskId,
  presetId: state.presetId,
  mode: state.mode,
  round: state.round,
});

export const sameProgress = (left: Progress, right: Progress) =>
  left.timer === right.timer &&
  left.taskId === right.taskId &&
  left.presetId === right.presetId &&
  left.mode === right.mode &&
  left.round === right.round;

export const companionOf = (state: AppState): CompanionRow => ({
  pet: state.settings.pet,
  celebratedStage: state.celebratedStage,
});

export const settingsToRow = (settings: Settings): SettingsRow => ({
  dark: settings.dark,
  quiet: settings.quiet,
  fast: settings.fast,
  rain: settings.mix.rain,
  cafe: settings.mix.cafe,
  brown: settings.mix.brown,
  social: settings.blocked.social,
  shorts: settings.blocked.shorts,
  messages: settings.blocked.messages,
  goal: settings.goal,
  paired: settings.paired,
  owned: settings.owned,
  soundFocusOnly: settings.soundFocusOnly,
});

export const settingsFromRow = (row: SettingsRow): Omit<Settings, "pet"> => ({
  dark: row.dark,
  quiet: row.quiet,
  fast: row.fast,
  mix: { rain: row.rain, cafe: row.cafe, brown: row.brown },
  blocked: { social: row.social, shorts: row.shorts, messages: row.messages },
  goal: row.goal,
  paired: row.paired,
  owned: row.owned,
  soundFocusOnly: row.soundFocusOnly,
});

const idleRun = {
  phase: null,
  startedAt: null,
  target: null,
  banked: null,
  since: null,
  planWork: null,
  planRest: null,
  planLong: null,
  planEvery: null,
  planAuto: null,
} as const;

const runOf = (timer: Timer) => {
  if (Timer.guards.Ready(timer)) return { kind: "Ready" as const, review: null, ...idleRun };
  if (Timer.guards.BreakOver(timer))
    return { kind: "BreakOver" as const, review: null, ...idleRun };
  if (Timer.guards.AwaitingReview(timer))
    return { kind: "AwaitingReview" as const, review: timer.id, ...idleRun };
  return {
    kind: Timer.guards.Running(timer) ? ("Running" as const) : ("Paused" as const),
    review: null,
    phase: timer.phase,
    startedAt: timer.startedAt,
    target: timer.target,
    banked: timer.banked,
    since: Timer.guards.Running(timer) ? timer.since : null,
    planWork: timer.plan.work,
    planRest: timer.plan.rest,
    planLong: timer.plan.long,
    planEvery: timer.plan.every,
    planAuto: timer.plan.auto,
  };
};

export const progressToRow = (progress: Progress): TimerRow => ({
  ...runOf(progress.timer),
  taskId: progress.taskId,
  presetId: progress.presetId,
  mode: progress.mode,
  round: progress.round,
});

const planOfRow = (row: TimerRow) =>
  row.planWork === null
    ? null
    : {
        work: row.planWork,
        rest: row.planRest,
        long: row.planLong,
        every: row.planEvery,
        auto: row.planAuto,
      };

export const progressOfRow = (row: TimerRow) =>
  Schema.decodeUnknownEffect(Timer)({
    _tag: row.kind,
    id: row.review,
    phase: row.phase,
    startedAt: row.startedAt,
    target: row.target,
    banked: row.banked,
    since: row.since,
    plan: planOfRow(row),
  }).pipe(
    Effect.map((timer): Progress => ({
      timer,
      taskId: row.taskId,
      presetId: row.presetId,
      mode: row.mode,
      round: row.round,
    })),
  );
