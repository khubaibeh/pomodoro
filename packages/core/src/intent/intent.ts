import { Effect, Option, Result, Schema, Struct } from "effect";
import { celebrate, choosePet } from "../companion/companion.ts";
import {
  addManualTime,
  deleteRecord,
  editRecord,
  rateDay,
  setRecordDetails,
} from "../history/history.ts";
import {
  type AppState,
  HabitId,
  Millis,
  Minutes,
  Mode,
  Moment,
  Pet,
  PresetId,
  Rating,
  SessionId,
  Settings,
  StepId,
  TaskId,
  TimerTag,
  timerTag,
} from "../model/model.ts";
import { addHabit, deleteHabit, toggleHabit } from "../planning/habits.ts";
import { addPreset, deletePreset, updatePreset } from "../planning/presets.ts";
import {
  addStep,
  addTask,
  chooseTask,
  deleteStep,
  deleteTask,
  editTask,
  toggleStep,
  toggleTask,
} from "../planning/tasks.ts";
import * as Engine from "../timer/timer.ts";

const TaskDraft = Schema.Struct({
  name: Schema.String,
  project: Schema.String,
  due: Schema.String,
  step: Schema.String,
});

const TaskEdit = TaskDraft.mapFields(Struct.omit(["step"]));

const PresetDraft = Schema.Struct({
  name: Schema.String,
  work: Schema.Finite,
  rest: Schema.Finite,
  long: Schema.Finite,
  every: Schema.Finite,
  auto: Schema.Boolean,
});

const TimeEntry = Schema.Struct({
  taskName: Schema.String,
  date: Schema.String,
  start: Schema.String,
  end: Schema.String,
  note: Schema.String,
});

const DayOffset = Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: -36_500, maximum: 0 })));

const sameSettings = Schema.toEquivalence(Settings);

export const SettingsPatch = Settings.mapFields(Struct.omit(["fast"])).mapFields(
  Struct.map(Schema.optionalKey),
);
export type SettingsPatch = typeof SettingsPatch.Type;

const Nothing = Schema.Null;

interface Options<I> {
  readonly guarded?: boolean;
  readonly at?: (env: Engine.Env, input: I) => number;
}

interface Definition<I, O> {
  readonly run: (state: AppState, env: Engine.Env, input: I) => O;
  readonly next: (output: O, state: AppState) => AppState;
  readonly decode: (raw: unknown) => Option.Option<I>;
  readonly guarded: boolean;
  readonly at: (env: Engine.Env, input: I) => number;
  readonly replay: (state: AppState, envelope: Envelope, env: Engine.Env) => Replayed;
}

const define = <I, O>(
  input: Schema.Codec<I, unknown>,
  run: (state: AppState, env: Engine.Env, input: I) => O,
  next: (output: O, state: AppState) => AppState,
  options: Options<I> = {},
): Definition<I, O> => {
  const decode = Schema.decodeUnknownOption(input);
  const guarded = options.guarded ?? false;
  const at = options.at ?? ((env: Engine.Env) => env.now);
  return {
    run,
    next,
    decode,
    guarded,
    at,
    replay: (state, envelope, env) =>
      Option.match(decode(envelope.input), {
        onNone: () => ({ settled: state, state, accepted: false }),
        onSome: (decoded) => {
          const timed: Engine.Env = { ...env, now: at(env, decoded) };
          const settled = Engine.settle(state, timed);
          const allowed = !guarded || (envelope.expect !== null && meets(settled, envelope.expect));
          return allowed
            ? { settled, state: next(run(settled, timed, decoded), settled), accepted: true }
            : { settled, state: settled, accepted: false };
        },
      }),
  };
};

const sameFields = (next: AppState, state: AppState): boolean =>
  Object.entries(next).every(
    ([key, value]) => Object.hasOwn(state, key) && Reflect.get(state, key) === value,
  );

const change = <I>(
  input: Schema.Codec<I, unknown>,
  run: (state: AppState, env: Engine.Env, input: I) => AppState,
  options?: Options<I>,
) => define(input, run, (output, state) => (sameFields(output, state) ? state : output), options);

const timer = <I>(
  input: Schema.Codec<I, unknown>,
  run: (state: AppState, env: Engine.Env, input: I) => AppState,
  at?: (env: Engine.Env, input: I) => number,
) => change(input, run, at === undefined ? { guarded: true } : { guarded: true, at });

const edit = <I, E>(
  input: Schema.Codec<I, unknown>,
  run: (state: AppState, env: Engine.Env, input: I) => Result.Result<AppState, E>,
) => define(input, run, (output, state) => Result.getOrElse(output, () => state));

const create = <I, Id, E>(
  input: Schema.Codec<I, unknown>,
  run: (
    state: AppState,
    env: Engine.Env,
    input: I,
  ) => Result.Result<{ readonly state: AppState; readonly id: Id }, E>,
) =>
  define(input, run, (output, state) =>
    Result.match(output, { onSuccess: (created) => created.state, onFailure: () => state }),
  );

const definitions = {
  startFocus: timer(Schema.NullOr(TaskId), (state, env, taskId) =>
    Engine.startFocus(taskId === null ? state : chooseTask(state, taskId), env),
  ),
  startBreak: timer(Schema.NullOr(Minutes), (state, env, minutes) =>
    Engine.startBreak(state, env, minutes ?? undefined),
  ),
  pause: timer(Nothing, (state, env) => Engine.pause(state, env)),
  resume: timer(Nothing, (state, env) => Engine.resume(state, env)),
  pauseFocus: timer(
    Millis,
    (state, env) => (Engine.currentPhase(state) === "Focus" ? Engine.pause(state, env) : state),
    (env, at) => Math.min(env.now, at),
  ),
  addTime: timer(Minutes, (state, _env, minutes) => Engine.addTime(state, minutes)),
  skip: timer(Nothing, (state, env) => Engine.skip(state, env)),
  endEarly: timer(Nothing, (state, env) => Engine.endEarly(state, env)),
  saveReview: timer(
    Schema.Struct({ stars: Schema.Finite, note: Schema.String }),
    (state, _env, review) => Engine.saveReview(state, review.stars, review.note),
  ),
  discardReview: timer(Nothing, (state) => Engine.discardReview(state)),
  dismissNotice: timer(Nothing, (state) => Engine.dismissNotice(state)),
  setMode: change(Mode, (state, _env, mode) => Engine.setMode(state, mode)),
  choosePreset: change(PresetId, (state, _env, id) => Engine.choosePreset(state, id)),
  addPreset: create(PresetDraft, (state, env, draft) => addPreset(state, env, draft)),
  updatePreset: edit(Schema.Struct({ id: PresetId, draft: PresetDraft }), (state, _env, input) =>
    updatePreset(state, input.id, input.draft),
  ),
  deletePreset: change(PresetId, (state, _env, id) => deletePreset(state, id)),
  chooseTask: change(Schema.NullOr(TaskId), (state, _env, id) => chooseTask(state, id)),
  addTask: create(TaskDraft, (state, env, draft) => addTask(state, env, draft)),
  editTask: edit(Schema.Struct({ id: TaskId, draft: TaskEdit }), (state, _env, input) =>
    editTask(state, input.id, input.draft),
  ),
  deleteTask: change(TaskId, (state, _env, id) => deleteTask(state, id)),
  toggleTask: change(TaskId, (state, _env, id) => toggleTask(state, id)),
  addStep: edit(Schema.Struct({ taskId: TaskId, text: Schema.String }), (state, env, input) =>
    addStep(state, env, input.taskId, input.text),
  ),
  toggleStep: change(Schema.Struct({ taskId: TaskId, stepId: StepId }), (state, _env, input) =>
    toggleStep(state, input.taskId, input.stepId),
  ),
  deleteStep: change(Schema.Struct({ taskId: TaskId, stepId: StepId }), (state, _env, input) =>
    deleteStep(state, input.taskId, input.stepId),
  ),
  addManualTime: create(TimeEntry, (state, env, entry) => addManualTime(state, env, entry)),
  editRecord: create(Schema.Struct({ id: SessionId, entry: TimeEntry }), (state, env, input) =>
    editRecord(state, env, input.id, input.entry),
  ),
  setRecordDetails: change(
    Schema.Struct({ id: SessionId, stars: Schema.Finite, note: Schema.String }),
    (state, _env, input) =>
      setRecordDetails(state, input.id, { stars: input.stars, note: input.note }),
  ),
  deleteRecord: change(SessionId, (state, _env, id) => deleteRecord(state, id)),
  rateDay: change(Schema.Struct({ offset: DayOffset, rating: Rating }), (state, env, input) =>
    rateDay(state, env.now, input.offset, input.rating),
  ),
  addHabit: create(Schema.String, (state, env, name) => addHabit(state, env, name)),
  toggleHabit: change(HabitId, (state, env, id) => toggleHabit(state, id, env.now)),
  deleteHabit: change(HabitId, (state, _env, id) => deleteHabit(state, id)),
  updateSettings: change(SettingsPatch, (state, _env, patch) =>
    Option.match(Settings.makeOption({ ...state.settings, ...patch }), {
      onNone: () => state,
      onSome: (settings) =>
        sameSettings(settings, state.settings) ? state : { ...state, settings },
    }),
  ),
  setFast: change(Schema.Boolean, (state, env, fast) => Engine.setFast(state, env, fast)),
  choosePet: change(Pet, (state, _env, pet) => choosePet(state, pet)),
  celebrate: change(Nothing, (state) => celebrate(state)),
};

type Definitions = typeof definitions;

export type IntentName = keyof Definitions;

export type IntentInput<N extends IntentName> = Parameters<Definitions[N]["run"]>[2];

export type IntentOutput<N extends IntentName> = ReturnType<Definitions[N]["run"]>;

export const intents: { readonly [N in IntentName]: Definition<IntentInput<N>, IntentOutput<N>> } =
  definitions;

export const intentNames = Struct.keys(definitions);

export const Expect = Schema.Struct({
  tag: TimerTag,
  startedAt: Schema.NullOr(Millis),
  review: Schema.NullOr(SessionId),
});
export type Expect = typeof Expect.Type;

export const expectOf = (state: AppState): Expect => ({
  tag: timerTag(state.timer),
  startedAt: Engine.activeTimer(state)?.startedAt ?? null,
  review: Engine.reviewId(state) ?? null,
});

export const meets = (state: AppState, expect: Expect): boolean => {
  const actual = expectOf(state);
  return (
    actual.tag === expect.tag &&
    actual.startedAt === expect.startedAt &&
    actual.review === expect.review
  );
};

export const Envelope = Schema.Struct({
  name: Schema.Literals(intentNames),
  input: Schema.Unknown,
  expect: Schema.NullOr(Expect),
  now: Moment,
  ids: Schema.Array(Schema.String),
  revision: Schema.Int,
});
export type Envelope = typeof Envelope.Type;

export class EnvelopeRefused extends Schema.TaggedError<
  EnvelopeRefused,
  { readonly brand: unique symbol }
>()("EnvelopeRefused", {
  issue: Schema.String,
}) {}

export const decodeEnvelope = (raw: unknown) =>
  Schema.decodeUnknownEffect(Envelope)(raw).pipe(
    Effect.mapError((cause) => new EnvelopeRefused({ issue: cause.message })),
  );

export type Role = "main" | "mini";

export interface Ran<O> {
  readonly settled: AppState;
  readonly expect: Expect | null;
  readonly output: O;
  readonly next: AppState;
}

export const runIntent = <N extends IntentName>(
  state: AppState,
  name: N,
  input: IntentInput<N>,
  env: Engine.Env,
): Ran<IntentOutput<N>> => {
  const definition: Definition<IntentInput<N>, IntentOutput<N>> = intents[name];
  const timed: Engine.Env = { ...env, now: definition.at(env, input) };
  const settled = Engine.settle(state, timed);
  const output = definition.run(settled, timed, input);
  return {
    settled,
    expect: definition.guarded ? expectOf(settled) : null,
    output,
    next: definition.next(output, settled),
  };
};

export interface Replayed {
  readonly settled: AppState;
  readonly state: AppState;
  readonly accepted: boolean;
}

const idsIn = (state: AppState): ReadonlySet<string> =>
  new Set<string>([
    ...state.presets.map((preset) => preset.id),
    ...state.tasks.flatMap((task) => [task.id, ...task.steps.map((step) => step.id)]),
    ...state.log.map((row) => row.id),
    ...state.habits.map((habit) => habit.id),
  ]);

const issuer = (state: AppState, offered: ReadonlyArray<string>, freshId: () => string) => {
  const queue = [...offered];
  const issued = new Set<string>();
  let known: ReadonlySet<string> | undefined;
  const usable = (id: string): boolean => {
    known ??= idsIn(state);
    return id !== "" && !known.has(id) && !issued.has(id);
  };
  return (): string => {
    const next = queue.shift();
    const id = next !== undefined && usable(next) ? next : freshId();
    issued.add(id);
    return id;
  };
};

export const replay = (state: AppState, envelope: Envelope, freshId: () => string): Replayed => {
  const env: Engine.Env = { now: envelope.now, newId: issuer(state, envelope.ids, freshId) };
  return intents[envelope.name].replay(state, envelope, env);
};
