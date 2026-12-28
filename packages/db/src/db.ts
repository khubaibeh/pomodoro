import {
  AppState,
  type DayKey,
  Habit,
  type HabitId,
  Preset,
  type PresetId,
  type Rating,
  type SessionId,
  SessionRecord,
  type Settings,
  type Step,
  type StepId,
  Task,
  type TaskId,
  initialState,
} from "@pomodoro/core/model";
import { type SQL, and, eq, sql } from "drizzle-orm";
import { Context, Effect, Layer, Option, Schema, Semaphore } from "effect";
import { type Edge, diffList, diffRecord, diffValues, layoutOf } from "./changes.ts";
import { Database, DbError, type Sqlite, StateRejected, attempt, transaction } from "./database.ts";
import {
  CompanionRow,
  type Progress,
  RatingRow,
  SettingsRow,
  TimerRow,
  companionOf,
  progressOf,
  progressOfRow,
  progressToRow,
  sameProgress,
  settingsFromRow,
  settingsToRow,
} from "./rows.ts";
import {
  companion as companionTable,
  habitDays,
  habits as habitTable,
  presets as presetTable,
  ratings as ratingTable,
  sessions as sessionTable,
  settings as settingsTable,
  steps as stepTable,
  tasks as taskTable,
  timer as timerTable,
} from "./schema/tables.ts";

export interface DbApi {
  readonly load: Effect.Effect<Option.Option<AppState>, DbError>;
  readonly replace: (state: AppState) => Effect.Effect<void, DbError | StateRejected>;
  readonly commit: (
    before: AppState,
    after: AppState,
  ) => Effect.Effect<void, DbError | StateRejected>;
  readonly clear: Effect.Effect<void, DbError | StateRejected>;
  readonly check: (state: AppState) => Effect.Effect<void, StateRejected>;
}

interface Groups {
  readonly presets: {
    readonly list: Effect.Effect<ReadonlyArray<Preset>, DbError>;
    readonly insert: (preset: Preset, edge: Edge) => Effect.Effect<void, DbError>;
    readonly order: (ids: ReadonlyArray<PresetId>) => Effect.Effect<void, DbError>;
    readonly update: (preset: Preset) => Effect.Effect<void, DbError>;
    readonly remove: (id: PresetId) => Effect.Effect<void, DbError>;
  };
  readonly tasks: {
    readonly list: Effect.Effect<ReadonlyArray<Task>, DbError>;
    readonly insert: (task: Task, edge: Edge) => Effect.Effect<void, DbError>;
    readonly order: (ids: ReadonlyArray<TaskId>) => Effect.Effect<void, DbError>;
    readonly update: (task: Task) => Effect.Effect<void, DbError>;
    readonly remove: (id: TaskId) => Effect.Effect<void, DbError>;
  };
  readonly steps: {
    readonly insert: (taskId: TaskId, step: Step) => Effect.Effect<void, DbError>;
    readonly update: (step: Step) => Effect.Effect<void, DbError>;
    readonly remove: (id: StepId) => Effect.Effect<void, DbError>;
  };
  readonly sessions: {
    readonly list: Effect.Effect<ReadonlyArray<SessionRecord>, DbError>;
    readonly insert: (session: SessionRecord, edge: Edge) => Effect.Effect<void, DbError>;
    readonly order: (ids: ReadonlyArray<SessionId>) => Effect.Effect<void, DbError>;
    readonly update: (session: SessionRecord) => Effect.Effect<void, DbError>;
    readonly remove: (id: SessionId) => Effect.Effect<void, DbError>;
  };
  readonly habits: {
    readonly list: Effect.Effect<ReadonlyArray<Habit>, DbError>;
    readonly insert: (habit: Habit, edge: Edge) => Effect.Effect<void, DbError>;
    readonly order: (ids: ReadonlyArray<HabitId>) => Effect.Effect<void, DbError>;
    readonly rename: (id: HabitId, name: string) => Effect.Effect<void, DbError>;
    readonly remove: (id: HabitId) => Effect.Effect<void, DbError>;
    readonly markDay: (id: HabitId, day: DayKey) => Effect.Effect<void, DbError>;
    readonly unmarkDay: (id: HabitId, day: DayKey) => Effect.Effect<void, DbError>;
  };
  readonly ratings: {
    readonly list: Effect.Effect<Readonly<Record<DayKey, Rating>>, DbError>;
    readonly set: (day: DayKey, rating: Rating) => Effect.Effect<void, DbError>;
    readonly remove: (day: DayKey) => Effect.Effect<void, DbError>;
  };
  readonly settings: {
    readonly get: Effect.Effect<Option.Option<Omit<Settings, "pet">>, DbError>;
    readonly save: (settings: Settings) => Effect.Effect<void, DbError>;
  };
  readonly companion: {
    readonly get: Effect.Effect<Option.Option<CompanionRow>, DbError>;
    readonly save: (companion: CompanionRow) => Effect.Effect<void, DbError>;
  };
  readonly timer: {
    readonly get: Effect.Effect<Option.Option<Progress>, DbError>;
    readonly save: (progress: Progress) => Effect.Effect<void, DbError>;
  };
}

type Guard = <A, E>(effect: Effect.Effect<A, E>) => Effect.Effect<A, E>;

type Ordered = typeof presetTable | typeof taskTable | typeof sessionTable | typeof habitTable;

const decodeAs =
  <S extends Schema.Constraint>(operation: string, schema: S) =>
  (input: unknown) =>
    Schema.decodeUnknownEffect(schema)(input).pipe(
      Effect.mapError((cause) => new DbError({ operation, cause })),
    );

const slot = (table: Ordered, edge: Edge): SQL<number> =>
  edge === "first"
    ? sql`(select coalesce(min(${table.position}), 1) - 1 from ${table})`
    : sql`(select coalesce(max(${table.position}), -1) + 1 from ${table})`;

const stepSlot = (taskId: TaskId): SQL<number> =>
  sql`(select coalesce(max(${stepTable.position}), -1) + 1 from ${stepTable} where ${stepTable.taskId} = ${taskId})`;

const daySlot = (habitId: HabitId): SQL<number> =>
  sql`(select coalesce(max(${habitDays.position}), -1) + 1 from ${habitDays} where ${habitDays.habitId} = ${habitId})`;

const presetColumns = {
  id: presetTable.id,
  name: presetTable.name,
  work: presetTable.work,
  rest: presetTable.rest,
  long: presetTable.long,
  every: presetTable.every,
  auto: presetTable.auto,
};

const sessionColumns = {
  id: sessionTable.id,
  taskId: sessionTable.taskId,
  start: sessionTable.start,
  end: sessionTable.end,
  ms: sessionTable.ms,
  status: sessionTable.status,
  planned: sessionTable.planned,
  stars: sessionTable.stars,
  note: sessionTable.note,
  mode: sessionTable.mode,
  fast: sessionTable.fast,
};

const settingsColumns = {
  dark: settingsTable.dark,
  quiet: settingsTable.quiet,
  fast: settingsTable.fast,
  rain: settingsTable.rain,
  cafe: settingsTable.cafe,
  brown: settingsTable.brown,
  social: settingsTable.social,
  shorts: settingsTable.shorts,
  messages: settingsTable.messages,
  goal: settingsTable.goal,
  paired: settingsTable.paired,
  owned: settingsTable.owned,
  soundFocusOnly: settingsTable.soundFocusOnly,
};

const timerColumns = {
  kind: timerTable.kind,
  phase: timerTable.phase,
  startedAt: timerTable.startedAt,
  target: timerTable.target,
  banked: timerTable.banked,
  since: timerTable.since,
  planWork: timerTable.planWork,
  planRest: timerTable.planRest,
  planLong: timerTable.planLong,
  planEvery: timerTable.planEvery,
  planAuto: timerTable.planAuto,
  taskId: timerTable.taskId,
  presetId: timerTable.presetId,
  mode: timerTable.mode,
  round: timerTable.round,
  review: timerTable.review,
};

const presetValues = (preset: Preset) => ({
  name: preset.name,
  work: preset.work,
  rest: preset.rest,
  long: preset.long,
  every: preset.every,
  auto: preset.auto,
});

const taskValues = (task: Task) => ({
  name: task.name,
  project: task.project,
  due: task.due,
  done: task.done,
});

const sessionValues = (session: SessionRecord) => ({
  taskId: session.taskId,
  start: session.start,
  end: session.end,
  ms: session.ms,
  status: session.status,
  planned: session.planned,
  stars: session.stars,
  note: session.note,
  mode: session.mode,
  fast: session.fast,
});

const singleton = { id: 1 } as const;

const groupsOf = (conn: Sqlite, guard: Guard): Groups => {
  const run = <A>(operation: string, query: () => PromiseLike<A>) =>
    guard(attempt(operation, async () => query()));

  const first = <S extends Schema.Constraint>(operation: string, schema: S) =>
    Effect.flatMap((rows: ReadonlyArray<unknown>) =>
      rows.length === 0
        ? Effect.succeedNone
        : decodeAs(operation, schema)(rows[0]).pipe(Effect.map(Option.some)),
    );

  const order =
    (table: Ordered, operation: string) =>
    (ids: ReadonlyArray<string>): Effect.Effect<void, DbError> =>
      Effect.forEach(
        ids,
        (id, position) =>
          run(operation, () => conn.update(table).set({ position }).where(eq(table.id, id))),
        { discard: true },
      );

  const presets: Groups["presets"] = {
    list: run("presets.list", () =>
      conn.select(presetColumns).from(presetTable).orderBy(presetTable.position),
    ).pipe(Effect.flatMap(decodeAs("presets.list", Schema.Array(Preset)))),
    insert: (preset, edge) =>
      run("presets.insert", () =>
        conn
          .insert(presetTable)
          .values({ id: preset.id, position: slot(presetTable, edge), ...presetValues(preset) }),
      ),
    update: (preset) =>
      run("presets.update", () =>
        conn.update(presetTable).set(presetValues(preset)).where(eq(presetTable.id, preset.id)),
      ),
    remove: (id) =>
      run("presets.remove", () => conn.delete(presetTable).where(eq(presetTable.id, id))),
    order: order(presetTable, "presets.order"),
  };

  const steps: Groups["steps"] = {
    insert: (taskId, step) =>
      run("steps.insert", () =>
        conn.insert(stepTable).values({
          id: step.id,
          taskId,
          position: stepSlot(taskId),
          text: step.text,
          done: step.done,
        }),
      ),
    update: (step) =>
      run("steps.update", () =>
        conn
          .update(stepTable)
          .set({ text: step.text, done: step.done })
          .where(eq(stepTable.id, step.id)),
      ),
    remove: (id) => run("steps.remove", () => conn.delete(stepTable).where(eq(stepTable.id, id))),
  };

  const tasks: Groups["tasks"] = {
    list: run("tasks.list", () =>
      conn.query.tasks.findMany({
        columns: { id: true, name: true, project: true, due: true, done: true },
        orderBy: [taskTable.position],
        with: {
          steps: { columns: { id: true, text: true, done: true }, orderBy: [stepTable.position] },
        },
      }),
    ).pipe(Effect.flatMap(decodeAs("tasks.list", Schema.Array(Task)))),
    insert: (task, edge) =>
      run("tasks.insert", () =>
        conn
          .insert(taskTable)
          .values({ id: task.id, position: slot(taskTable, edge), ...taskValues(task) }),
      ).pipe(
        Effect.andThen(
          Effect.forEach(task.steps, (step) => steps.insert(task.id, step), { discard: true }),
        ),
      ),
    update: (task) =>
      run("tasks.update", () =>
        conn.update(taskTable).set(taskValues(task)).where(eq(taskTable.id, task.id)),
      ),
    remove: (id) => run("tasks.remove", () => conn.delete(taskTable).where(eq(taskTable.id, id))),
    order: order(taskTable, "tasks.order"),
  };

  const sessions: Groups["sessions"] = {
    list: run("sessions.list", () =>
      conn.select(sessionColumns).from(sessionTable).orderBy(sessionTable.position),
    ).pipe(Effect.flatMap(decodeAs("sessions.list", Schema.Array(SessionRecord)))),
    insert: (session, edge) =>
      run("sessions.insert", () =>
        conn.insert(sessionTable).values({
          id: session.id,
          position: slot(sessionTable, edge),
          ...sessionValues(session),
        }),
      ),
    update: (session) =>
      run("sessions.update", () =>
        conn
          .update(sessionTable)
          .set(sessionValues(session))
          .where(eq(sessionTable.id, session.id)),
      ),
    remove: (id) =>
      run("sessions.remove", () => conn.delete(sessionTable).where(eq(sessionTable.id, id))),
    order: order(sessionTable, "sessions.order"),
  };

  const habits: Groups["habits"] = {
    list: run("habits.list", () =>
      conn.query.habits.findMany({
        columns: { id: true, name: true },
        orderBy: [habitTable.position],
        with: { days: { columns: { day: true }, orderBy: [habitDays.position] } },
      }),
    ).pipe(
      Effect.map((rows) =>
        rows.map((row) => ({ id: row.id, name: row.name, done: row.days.map(({ day }) => day) })),
      ),
      Effect.flatMap(decodeAs("habits.list", Schema.Array(Habit))),
    ),
    markDay: (id, day) =>
      run("habits.markDay", () =>
        conn
          .insert(habitDays)
          .values({ habitId: id, day, position: daySlot(id) })
          .onConflictDoNothing(),
      ),
    unmarkDay: (id, day) =>
      run("habits.unmarkDay", () =>
        conn.delete(habitDays).where(and(eq(habitDays.habitId, id), eq(habitDays.day, day))),
      ),
    insert: (habit, edge) =>
      run("habits.insert", () =>
        conn
          .insert(habitTable)
          .values({ id: habit.id, position: slot(habitTable, edge), name: habit.name }),
      ).pipe(
        Effect.andThen(
          Effect.forEach(habit.done, (day) => habits.markDay(habit.id, day), { discard: true }),
        ),
      ),
    rename: (id, name) =>
      run("habits.rename", () =>
        conn.update(habitTable).set({ name }).where(eq(habitTable.id, id)),
      ),
    remove: (id) =>
      run("habits.remove", () => conn.delete(habitTable).where(eq(habitTable.id, id))),
    order: order(habitTable, "habits.order"),
  };

  const ratings: Groups["ratings"] = {
    list: run("ratings.list", () => conn.select().from(ratingTable).orderBy(ratingTable.day)).pipe(
      Effect.flatMap(decodeAs("ratings.list", Schema.Array(RatingRow))),
      Effect.map((rows) => Object.fromEntries(rows.map((row) => [row.day, row.stars]))),
    ),
    set: (day, stars) =>
      run("ratings.set", () =>
        conn
          .insert(ratingTable)
          .values({ day, stars })
          .onConflictDoUpdate({ target: ratingTable.day, set: { stars } }),
      ),
    remove: (day) =>
      run("ratings.remove", () => conn.delete(ratingTable).where(eq(ratingTable.day, day))),
  };

  const settings: Groups["settings"] = {
    get: run("settings.get", () => conn.select(settingsColumns).from(settingsTable)).pipe(
      first("settings.get", SettingsRow),
      Effect.map(Option.map(settingsFromRow)),
    ),
    save: (value) => {
      const row = settingsToRow(value);
      return run("settings.save", () =>
        conn
          .insert(settingsTable)
          .values({ ...singleton, ...row })
          .onConflictDoUpdate({ target: settingsTable.id, set: row }),
      );
    },
  };

  const companion: Groups["companion"] = {
    get: run("companion.get", () =>
      conn
        .select({ pet: companionTable.pet, celebratedStage: companionTable.celebratedStage })
        .from(companionTable),
    ).pipe(first("companion.get", CompanionRow)),
    save: (value) =>
      run("companion.save", () =>
        conn
          .insert(companionTable)
          .values({ ...singleton, ...value })
          .onConflictDoUpdate({ target: companionTable.id, set: value }),
      ),
  };

  const timer: Groups["timer"] = {
    get: run("timer.get", () => conn.select(timerColumns).from(timerTable)).pipe(
      first("timer.get", TimerRow),
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.succeedNone,
          onSome: (row) =>
            progressOfRow(row).pipe(
              Effect.map(Option.some),
              Effect.mapError((cause) => new DbError({ operation: "timer.get", cause })),
            ),
        }),
      ),
    ),
    save: (progress) => {
      const row = progressToRow(progress);
      return run("timer.save", () =>
        conn
          .insert(timerTable)
          .values({ ...singleton, ...row })
          .onConflictDoUpdate({ target: timerTable.id, set: row }),
      );
    },
  };

  return { presets, tasks, steps, sessions, habits, ratings, settings, companion, timer };
};

const place = <A extends { readonly id: string }>(
  group: {
    readonly insert: (item: A, edge: Edge) => Effect.Effect<void, DbError>;
    readonly order: (ids: ReadonlyArray<A["id"]>) => Effect.Effect<void, DbError>;
  },
  before: ReadonlyArray<A>,
  after: ReadonlyArray<A>,
) =>
  Effect.gen(function* () {
    const layout = layoutOf(before, after);
    for (const item of layout.first.toReversed()) yield* group.insert(item, "first");
    for (const item of layout.last) yield* group.insert(item, "last");
    if (layout.renumber) yield* group.order(after.map((item) => item.id));
  });

const chunkSize = 500;

const chunked = <A>(items: ReadonlyArray<A>) =>
  Array.from({ length: Math.ceil(items.length / chunkSize) }, (_, index) =>
    items.slice(index * chunkSize, (index + 1) * chunkSize),
  );

const insertAll = <T extends Parameters<Sqlite["insert"]>[0]>(
  conn: Sqlite,
  table: T,
  rows: ReadonlyArray<T["$inferInsert"]>,
) =>
  Effect.forEach(
    chunked(rows),
    (part) => attempt("replace", () => conn.insert(table).values(part)),
    { discard: true },
  );

const writeAll = (conn: Sqlite, state: AppState) =>
  Effect.gen(function* () {
    for (const table of [
      timerTable,
      stepTable,
      taskTable,
      sessionTable,
      habitDays,
      habitTable,
      ratingTable,
      presetTable,
      settingsTable,
      companionTable,
    ])
      yield* attempt("replace", () => conn.delete(table));
    yield* insertAll(
      conn,
      presetTable,
      state.presets.map((preset, position) => ({
        id: preset.id,
        position,
        ...presetValues(preset),
      })),
    );
    yield* insertAll(
      conn,
      taskTable,
      state.tasks.map((task, position) => ({ id: task.id, position, ...taskValues(task) })),
    );
    yield* insertAll(
      conn,
      stepTable,
      state.tasks.flatMap((task) =>
        task.steps.map((step, position) => ({
          id: step.id,
          taskId: task.id,
          position,
          text: step.text,
          done: step.done,
        })),
      ),
    );
    yield* insertAll(
      conn,
      sessionTable,
      state.log.map((session, position) => ({
        id: session.id,
        position,
        ...sessionValues(session),
      })),
    );
    yield* insertAll(
      conn,
      habitTable,
      state.habits.map((habit, position) => ({ id: habit.id, position, name: habit.name })),
    );
    yield* insertAll(
      conn,
      habitDays,
      state.habits.flatMap((habit) =>
        habit.done.map((day, position) => ({ habitId: habit.id, day, position })),
      ),
    );
    yield* insertAll(
      conn,
      ratingTable,
      diffRecord({}, state.ratings).set.map(([day, stars]) => ({ day, stars })),
    );
    yield* insertAll(conn, settingsTable, [{ ...singleton, ...settingsToRow(state.settings) }]);
    yield* insertAll(conn, companionTable, [{ ...singleton, ...companionOf(state) }]);
    yield* insertAll(conn, timerTable, [{ ...singleton, ...progressToRow(progressOf(state)) }]);
  });

const writeChanges = (groups: Groups, before: AppState, after: AppState) =>
  Effect.gen(function* () {
    const { presets, tasks, steps, sessions, habits, ratings, settings, companion, timer } = groups;
    const nextProgress = progressOf(after);
    if (!sameProgress(progressOf(before), nextProgress)) yield* timer.save(nextProgress);
    const presetChanges = diffList(before.presets, after.presets);
    for (const id of presetChanges.removed) yield* presets.remove(id);
    for (const change of presetChanges.changed) yield* presets.update(change.after);
    yield* place(presets, before.presets, after.presets);

    const taskChanges = diffList(before.tasks, after.tasks);
    for (const id of taskChanges.removed) yield* tasks.remove(id);
    yield* place(tasks, before.tasks, after.tasks);
    for (const change of taskChanges.changed) {
      yield* tasks.update(change.after);
      const stepChanges = diffList(change.before.steps, change.after.steps);
      for (const id of stepChanges.removed) yield* steps.remove(id);
      for (const step of stepChanges.changed) yield* steps.update(step.after);
      for (const step of stepChanges.added) yield* steps.insert(change.after.id, step);
    }

    const sessionChanges = diffList(before.log, after.log);
    for (const id of sessionChanges.removed) yield* sessions.remove(id);
    for (const change of sessionChanges.changed) yield* sessions.update(change.after);
    yield* place(sessions, before.log, after.log);

    const habitChanges = diffList(before.habits, after.habits);
    for (const id of habitChanges.removed) yield* habits.remove(id);
    yield* place(habits, before.habits, after.habits);
    for (const change of habitChanges.changed) {
      if (change.before.name !== change.after.name)
        yield* habits.rename(change.after.id, change.after.name);
      const days = diffValues(change.before.done, change.after.done);
      for (const day of days.removed) yield* habits.unmarkDay(change.after.id, day);
      for (const day of days.added) yield* habits.markDay(change.after.id, day);
    }

    const ratingChanges = diffRecord(before.ratings, after.ratings);
    for (const day of ratingChanges.removed) yield* ratings.remove(day);
    for (const [day, rating] of ratingChanges.set) yield* ratings.set(day, rating);

    if (before.settings !== after.settings) yield* settings.save(after.settings);
    const nextCompanion = companionOf(after);
    const lastCompanion = companionOf(before);
    if (
      nextCompanion.pet !== lastCompanion.pet ||
      nextCompanion.celebratedStage !== lastCompanion.celebratedStage
    )
      yield* companion.save(nextCompanion);
  });

const unguarded: Guard = (effect) => effect;

const loadable = (operation: string) => (state: AppState) =>
  Schema.decodeUnknownEffect(AppState)(state).pipe(
    Effect.mapError((cause) => new StateRejected({ operation, issue: cause.message })),
  );

const check: DbApi["check"] = (state) => Effect.asVoid(loadable("check")(state));

const make = Effect.gen(function* () {
  const database = yield* Database;
  const lock = yield* Semaphore.make(1);
  const groups = groupsOf(database, Semaphore.withPermits(lock, 1));

  const transact = (operation: string, body: (tx: Sqlite) => Effect.Effect<void, DbError>) =>
    transaction(database, operation, body).pipe(Semaphore.withPermits(lock, 1));

  const load: DbApi["load"] = Effect.gen(function* () {
    const progress = yield* groups.timer.get;
    const savedSettings = yield* groups.settings.get;
    const savedCompanion = yield* groups.companion.get;
    if (Option.isNone(progress) || Option.isNone(savedSettings) || Option.isNone(savedCompanion))
      return Option.none<AppState>();
    const candidate = {
      version: initialState.version,
      ...progress.value,
      tasks: yield* groups.tasks.list,
      presets: yield* groups.presets.list,
      log: yield* groups.sessions.list,
      ratings: yield* groups.ratings.list,
      habits: yield* groups.habits.list,
      settings: { ...savedSettings.value, pet: savedCompanion.value.pet },
      celebratedStage: savedCompanion.value.celebratedStage,
    };
    return Option.some(yield* decodeAs("load", AppState)(candidate));
  });

  const replace: DbApi["replace"] = (state) =>
    loadable("replace")(state).pipe(
      Effect.andThen(transact("replace", (tx) => writeAll(tx, state))),
    );

  const commit: DbApi["commit"] = (before, after) =>
    before === after
      ? Effect.void
      : loadable("commit")(after).pipe(
          Effect.andThen(
            transact("commit", (tx) => writeChanges(groupsOf(tx, unguarded), before, after)),
          ),
        );

  const api: DbApi = { load, replace, commit, clear: replace(initialState), check };
  return api;
});

export class Db extends Context.Service<Db, DbApi>()("@pomodoro/db/Db") {
  static readonly make = make;
  static readonly layer = Layer.effect(Db, make);
}
