import { Schema } from "effect";

export const minute = 60_000;

export const TaskId = Schema.NonEmptyString.pipe(Schema.brand("TaskId"));
export type TaskId = typeof TaskId.Type;

export const StepId = Schema.NonEmptyString.pipe(Schema.brand("StepId"));
export type StepId = typeof StepId.Type;

export const PresetId = Schema.NonEmptyString.pipe(Schema.brand("PresetId"));
export type PresetId = typeof PresetId.Type;

export const SessionId = Schema.NonEmptyString.pipe(Schema.brand("SessionId"));
export type SessionId = typeof SessionId.Type;

export const HabitId = Schema.NonEmptyString.pipe(Schema.brand("HabitId"));
export type HabitId = typeof HabitId.Type;

export const Name = Schema.Trimmed.pipe(Schema.check(Schema.isNonEmpty(), Schema.isMaxLength(120)));
export type Name = typeof Name.Type;

export const maxNote = 2000;

export const Note = Schema.Trimmed.pipe(Schema.check(Schema.isMaxLength(maxNote)));

export const clipNote = (text: string): string =>
  text
    .trim()
    .slice(0, maxNote)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trimEnd();

export const ClockTime = Schema.String.pipe(
  Schema.check(Schema.isPattern(/^([01]\d|2[0-3]):[0-5]\d$/)),
  Schema.brand("ClockTime"),
);
export type ClockTime = typeof ClockTime.Type;

export const DayKey = Schema.String.pipe(
  Schema.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)),
  Schema.brand("DayKey"),
);
export type DayKey = typeof DayKey.Type;

export const Millis = Schema.Finite.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(0)));

export const latestMoment = Date.UTC(9999, 11, 30);

export const Moment = Millis.pipe(Schema.check(Schema.isLessThanOrEqualTo(latestMoment)));

export const Minutes = Schema.Int.pipe(
  Schema.check(Schema.isBetween({ minimum: 1, maximum: 180 })),
);

export const Rounds = Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 2, maximum: 12 })));

export const Stars = Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 0, maximum: 5 })));
export type Stars = typeof Stars.Type;

export const Rating = Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 1, maximum: 5 })));
export type Rating = typeof Rating.Type;

export const Volume = Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 0, maximum: 100 })));

export const Preset = Schema.Struct({
  id: PresetId,
  name: Name,
  work: Minutes,
  rest: Minutes,
  long: Minutes,
  every: Rounds,
  auto: Schema.Boolean,
});
export type Preset = typeof Preset.Type;

export const Step = Schema.Struct({
  id: StepId,
  text: Name,
  done: Schema.Boolean,
});
export type Step = typeof Step.Type;

export const Task = Schema.Struct({
  id: TaskId,
  name: Name,
  project: Name,
  due: ClockTime,
  steps: Schema.Array(Step),
  done: Schema.Boolean,
});
export type Task = typeof Task.Type;

export const Mode = Schema.Literals(["Pomodoro", "Flow", "Countdown", "Stopwatch"]);
export type Mode = typeof Mode.Type;

export type CountUpMode = Extract<Mode, "Flow" | "Stopwatch">;

export const SessionStatus = Schema.Literals(["Completed", "Ended early", "Manual", "Skipped"]);
export type SessionStatus = typeof SessionStatus.Type;

export const SessionRecord = Schema.Struct({
  id: SessionId,
  taskId: Schema.NullOr(TaskId),
  start: Millis,
  end: Millis,
  ms: Millis,
  status: SessionStatus,
  planned: Millis,
  stars: Stars,
  note: Note,
  mode: Schema.NullOr(Mode),
  fast: Schema.Boolean,
}).pipe(
  Schema.check(
    Schema.makeFilter((row) =>
      (row.status === "Manual") === (row.mode === null)
        ? undefined
        : "only manual sessions have no mode",
    ),
  ),
);
export type SessionRecord = typeof SessionRecord.Type;

export const Habit = Schema.Struct({
  id: HabitId,
  name: Name,
  done: Schema.Array(DayKey),
});
export type Habit = typeof Habit.Type;

export const Pet = Schema.Literals(["pip", "moss", "luma"]);
export type Pet = typeof Pet.Type;

export const SoundMix = Schema.Struct({
  rain: Volume,
  cafe: Volume,
  brown: Volume,
});
export type SoundMix = typeof SoundMix.Type;

export const BlockedApps = Schema.Struct({
  social: Schema.Boolean,
  shorts: Schema.Boolean,
  messages: Schema.Boolean,
});
export type BlockedApps = typeof BlockedApps.Type;

export const Settings = Schema.Struct({
  dark: Schema.Boolean,
  quiet: Schema.Boolean,
  fast: Schema.Boolean,
  mix: SoundMix,
  blocked: BlockedApps,
  goal: Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 1, maximum: 1440 }))),
  paired: Schema.Boolean,
  owned: Schema.Boolean,
  pet: Pet,
  soundFocusOnly: Schema.Boolean,
});
export type Settings = typeof Settings.Type;

export const Phase = Schema.Literals(["Focus", "Break"]);
export type Phase = typeof Phase.Type;

export const Plan = Schema.Struct({
  work: Minutes,
  rest: Minutes,
  long: Minutes,
  every: Rounds,
  auto: Schema.Boolean,
});
export type Plan = typeof Plan.Type;

const runFields = {
  phase: Phase,
  startedAt: Millis,
  target: Millis,
  banked: Millis,
  plan: Plan,
};

export const Timer = Schema.TaggedUnion({
  Ready: {},
  AwaitingReview: { id: SessionId },
  BreakOver: {},
  Running: { ...runFields, since: Millis },
  Paused: runFields,
});
export type Timer = typeof Timer.Type;
export type TimerTag = Timer["_tag"];

export const timerTag = (timer: Timer): TimerTag =>
  Timer.match(timer, {
    Ready: () => "Ready" as const,
    AwaitingReview: () => "AwaitingReview" as const,
    BreakOver: () => "BreakOver" as const,
    Running: () => "Running" as const,
    Paused: () => "Paused" as const,
  });
export type RunningTimer = typeof Timer.cases.Running.Type;
export type PausedTimer = typeof Timer.cases.Paused.Type;
export type ActiveTimer = RunningTimer | PausedTimer;
export type IdleTimer = Exclude<Timer, ActiveTimer>;
export type AwaitingReviewTimer = typeof Timer.cases.AwaitingReview.Type;

export const TimerTag = Schema.Literals([
  "Ready",
  "AwaitingReview",
  "BreakOver",
  "Running",
  "Paused",
]);

export const readyTimer: Timer = Timer.cases.Ready.make({});

export const breakOverTimer: Timer = Timer.cases.BreakOver.make({});

export const stateVersion = 3;

const AppStateFields = Schema.Struct({
  version: Schema.Literal(stateVersion),
  tasks: Schema.Array(Task),
  taskId: Schema.NullOr(TaskId),
  presets: Schema.NonEmptyArray(Preset),
  presetId: PresetId,
  mode: Mode,
  round: Schema.Int.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(0))),
  timer: Timer,
  log: Schema.Array(SessionRecord),
  ratings: Schema.Record(DayKey, Rating),
  habits: Schema.Array(Habit),
  settings: Settings,
  celebratedStage: Schema.Int.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(1))),
});

type StateFields = typeof AppStateFields.Type;

const distinct = (values: ReadonlyArray<string>): boolean => new Set(values).size === values.length;

const stateRules: ReadonlyArray<readonly [string, (state: StateFields) => boolean]> = [
  [
    "presetId must name a preset",
    (state) => state.presets.some((preset) => preset.id === state.presetId),
  ],
  ["preset ids must be unique", (state) => distinct(state.presets.map((preset) => preset.id))],
  ["task ids must be unique", (state) => distinct(state.tasks.map((task) => task.id))],
  [
    "step ids must be unique",
    (state) => distinct(state.tasks.flatMap((task) => task.steps.map((step) => step.id))),
  ],
  ["session ids must be unique", (state) => distinct(state.log.map((row) => row.id))],
  ["habit ids must be unique", (state) => distinct(state.habits.map((habit) => habit.id))],
  ["habit days must be unique", (state) => state.habits.every((habit) => distinct(habit.done))],
  [
    "taskId must name a task",
    (state) => state.taskId === null || state.tasks.some((task) => task.id === state.taskId),
  ],
  [
    "the review must name a session",
    (state) => {
      const review = Timer.guards.AwaitingReview(state.timer) ? state.timer.id : null;
      return review === null || state.log.some((row) => row.id === review);
    },
  ],
];

export const AppState = AppStateFields.pipe(
  Schema.check(Schema.makeFilter((state) => stateRules.find(([, holds]) => !holds(state))?.[0])),
);
export type AppState = typeof AppState.Type;

export const AppStateJson = Schema.fromJsonString(AppState);

export const parseAppState = Schema.decodeUnknownOption(AppState);

export const encodeAppStateJson = Schema.encodeSync(AppStateJson);

export const defaultPresets: readonly [Preset, ...Array<Preset>] = [
  {
    id: PresetId.make("classic"),
    name: "Classic",
    work: 25,
    rest: 5,
    long: 15,
    every: 4,
    auto: false,
  },
  {
    id: PresetId.make("deep-work"),
    name: "Deep work",
    work: 50,
    rest: 10,
    long: 25,
    every: 3,
    auto: false,
  },
  {
    id: PresetId.make("quick-start"),
    name: "Quick start",
    work: 10,
    rest: 2,
    long: 10,
    every: 4,
    auto: false,
  },
];

export const defaultSettings: Settings = {
  dark: false,
  quiet: true,
  fast: false,
  mix: { rain: 35, cafe: 0, brown: 15 },
  blocked: { social: true, shorts: true, messages: false },
  goal: 120,
  paired: false,
  owned: false,
  pet: "pip",
  soundFocusOnly: true,
};

export const initialState: AppState = {
  version: stateVersion,
  tasks: [],
  taskId: null,
  presets: defaultPresets,
  presetId: defaultPresets[0].id,
  mode: "Pomodoro",
  round: 0,
  timer: readyTimer,
  log: [],
  ratings: {},
  habits: [],
  settings: defaultSettings,
  celebratedStage: 1,
};
