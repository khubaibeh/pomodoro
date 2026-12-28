import { Option, Result, Schema, Struct } from "effect";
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
  Mode,
  Pet,
  PresetId,
  Rating,
  SessionId,
  Settings,
  StepId,
  TaskId,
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

const sameSettings = Schema.toEquivalence(Settings);

export const SettingsPatch = Settings.mapFields(Struct.omit(["fast"])).mapFields(
  Struct.map(Schema.optionalKey),
);
export type SettingsPatch = typeof SettingsPatch.Type;

const Nothing = Schema.Null;

interface Definition<I, O> {
  readonly run: (state: AppState, env: Engine.Env, input: I) => O;
  readonly next: (output: O, state: AppState) => AppState;
  readonly apply: (state: AppState, env: Engine.Env, raw: unknown) => AppState;
}

const define = <I, O>(
  input: Schema.Codec<I, unknown>,
  run: (state: AppState, env: Engine.Env, input: I) => O,
  next: (output: O, state: AppState) => AppState,
): Definition<I, O> => {
  const decode = Schema.decodeUnknownOption(input);
  return {
    run,
    next,
    apply: (state, env, raw) =>
      Option.match(decode(raw), {
        onNone: () => state,
        onSome: (value) => next(run(state, env, value), state),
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
) => define(input, run, (output, state) => (sameFields(output, state) ? state : output));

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
  settle: change(Nothing, (state) => state),
  startFocus: change(Schema.NullOr(TaskId), (state, env, taskId) =>
    Engine.startFocus(taskId === null ? state : chooseTask(state, taskId), env),
  ),
  startBreak: change(Schema.NullOr(Schema.Finite), (state, env, minutes) =>
    Engine.startBreak(state, env, minutes ?? undefined),
  ),
  pause: change(Nothing, (state, env) => Engine.pause(state, env)),
  resume: change(Nothing, (state, env) => Engine.resume(state, env)),
  toggle: change(Nothing, (state, env) =>
    Engine.isRunning(state)
      ? Engine.pause(state, env)
      : Engine.isPaused(state)
        ? Engine.resume(state, env)
        : Engine.startFocus(state, env),
  ),
  pauseFocus: change(Millis, (state, env, at) =>
    Engine.currentPhase(state) === "Focus"
      ? Engine.pause(state, { ...env, now: Math.min(env.now, at) })
      : state,
  ),
  addTime: change(Schema.Finite, (state, _env, minutes) => Engine.addTime(state, minutes)),
  skip: change(Nothing, (state, env) => Engine.skip(state, env)),
  endEarly: change(Nothing, (state, env) => Engine.endEarly(state, env)),
  saveReview: change(
    Schema.Struct({ stars: Schema.Finite, note: Schema.String }),
    (state, _env, review) => Engine.saveReview(state, review.stars, review.note),
  ),
  dismissNotice: change(Nothing, (state) => Engine.dismissNotice(state)),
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
  rateDay: change(Schema.Struct({ offset: Schema.Int, rating: Rating }), (state, env, input) =>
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

export const Envelope = Schema.Struct({
  name: Schema.Literals(intentNames),
  input: Schema.Unknown,
  now: Millis,
  ids: Schema.Array(Schema.String),
  revision: Schema.Int,
});
export type Envelope = typeof Envelope.Type;

export const parseEnvelope = Schema.decodeUnknownOption(Envelope);

export type Role = "main" | "mini";

export const settleFor = (role: Role, state: AppState, env: Engine.Env) =>
  role === "main" ? Engine.settle(state, env) : state;

export const replay = (
  state: AppState,
  envelope: Envelope,
  role: Role,
  freshId: () => string,
): AppState => {
  const ids = [...envelope.ids];
  const env: Engine.Env = { now: envelope.now, newId: () => ids.shift() ?? freshId() };
  return settleFor(role, intents[envelope.name].apply(state, env, envelope.input), env);
};
