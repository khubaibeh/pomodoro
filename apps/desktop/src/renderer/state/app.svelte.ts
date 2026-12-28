import {
  type RoomItem,
  type Scene,
  companion,
  companionLine,
  itemStatus,
  newItem,
  poseFor,
  roomProgress,
  roster,
  upcomingItems,
} from "@pomodoro/core/companion";
import { formatClock } from "@pomodoro/core/format";
import { habitStreak, habitWeek } from "@pomodoro/core/habits";
import {
  type Period,
  type TimeEntry,
  dailyRating,
  dayTotals,
  goalProgress,
  periodDays,
  periodStats,
  projectTotals,
  sessionsOn,
  startOfDay,
  taskMs,
  toCsv,
  todayMs,
} from "@pomodoro/core/history";
import {
  type AppState,
  type Habit,
  type HabitId,
  type Mode,
  type Pet,
  type PresetId,
  type Rating,
  type SessionId,
  type SessionRecord,
  type SoundMix,
  type StepId,
  type TaskId,
  initialState,
} from "@pomodoro/core/model";
import { modeTraits } from "@pomodoro/core/modes";
import { displayPhase, phaseLabel } from "@pomodoro/core/phase";
import {
  type Storage,
  type Watcher,
  Storage as StorageCase,
  Watcher as WatcherCase,
} from "@pomodoro/core/status";
import { type PresetDraft } from "@pomodoro/core/presets";
import { type TaskDraft } from "@pomodoro/core/tasks";
import {
  type IntentInput,
  type IntentName,
  type IntentOutput,
  type SettingsPatch,
  runIntent,
} from "@pomodoro/core/intent";
import * as Engine from "@pomodoro/core/timer";
import {
  Clock,
  Context,
  Data,
  Effect,
  type Fiber,
  Layer,
  Result,
  type Scope,
  Stream,
} from "effect";
import type {
  CompanionApi,
  SessionHit,
  ShellCommand,
  Snapshot,
  Unsubscribe,
} from "../../preload/api.ts";
import { type SoundChannel, type SoundScene, Sound } from "../audio/sound.ts";
import {
  Companion,
  type CompanionClient,
  type IpcError,
  type RendererServices,
  rendererLayer,
} from "./runtime.ts";

export type WindowRole = "main" | "mini";

export type { SettingsPatch };

const fastTickMs = 250;

const nextTickMs = (state: AppState, now: number) =>
  Engine.speed(state) > 1 ? fastTickMs : 1005 - (Engine.elapsed(state, now) % 1000);

const channelPreviewMs = 2500;

const listen = <A, E>(stream: Stream.Stream<A, E>, handle: (value: A) => void) =>
  Stream.runForEach(stream, (value) => Effect.sync(() => handle(value))).pipe(
    Effect.forkScoped({ startImmediately: true }),
  );

export type Preview = Data.TaggedEnum<{
  None: {};
  Mix: { readonly mix: SoundMix };
  Channel: { readonly channel: SoundChannel; readonly until: number };
}>;

export const Preview = Data.taggedEnum<Preview>();

export type CsvExport = Data.TaggedEnum<{
  Idle: {};
  Saving: {};
  Saved: {};
  Cancelled: {};
  Failed: {};
}>;

export const CsvExport = Data.taggedEnum<CsvExport>();

const sceneOf = (state: AppState, preview: Preview): SoundScene => {
  const mix = Preview.$is("Mix")(preview) ? preview.mix : state.settings.mix;
  return {
    playing:
      Engine.isRunning(state) &&
      (Engine.currentPhase(state) === "Focus" || !state.settings.soundFocusOnly),
    mix,
    solo: Preview.$is("Channel")(preview)
      ? { channel: preview.channel, volume: mix[preview.channel] }
      : undefined,
  };
};

class AppStore {
  #state = $state.raw<AppState>(initialState);
  #now = $state(0);
  #today = $derived(startOfDay(this.#now));
  #room = $derived(roomProgress(this.#state));
  #display = $derived(displayPhase(this.#state));
  #context: Context.Context<RendererServices> | undefined;
  #role: WindowRole = "main";
  #revision = 0;
  #ticker: Fiber.Fiber<void> | undefined;
  #previewEnd: Fiber.Fiber<void> | undefined;
  #blocked = $state.raw<SessionHit | undefined>();
  #openAtLogin = $state(false);
  #storage = $state.raw<Storage>(StorageCase.cases.Writable.make({}));
  #protection = $state.raw<Watcher>(WatcherCase.cases.Off.make({}));
  #preview = $state.raw<Preview>(Preview.None());
  #csvExport = $state.raw<CsvExport>(CsvExport.Idle());
  #reviewListeners = new Set<() => void>();

  get state(): AppState {
    return this.#state;
  }

  get now(): number {
    return this.#now;
  }

  get today(): number {
    return this.#today;
  }

  readonly time = (): number => this.#time();

  get role(): WindowRole {
    return this.#role;
  }

  get tasks() {
    return this.#state.tasks;
  }

  get presets() {
    return this.#state.presets;
  }

  get log() {
    return this.#state.log;
  }

  get habits() {
    return this.#state.habits;
  }

  get settings() {
    return this.#state.settings;
  }

  get mode() {
    return this.#state.mode;
  }

  get round() {
    return this.#state.round;
  }

  get notice(): "BreakOver" | null {
    return Engine.isBreakOver(this.#state) ? "BreakOver" : null;
  }

  get display() {
    return this.#display;
  }

  get phaseLabel() {
    return phaseLabel(this.#display);
  }

  get isAwaitingReview() {
    return Engine.isAwaitingReview(this.#state);
  }

  get isBreakOver() {
    return Engine.isBreakOver(this.#state);
  }

  get traits() {
    return modeTraits[this.#state.mode];
  }

  get canSkip() {
    return Engine.canSkip(this.#state);
  }

  get nextOnSkip() {
    return Engine.nextOnSkip(this.#state);
  }

  get plan() {
    return Engine.currentPlan(this.#state);
  }

  get storage() {
    return this.#storage;
  }

  get protection() {
    return this.#protection;
  }

  get preview() {
    return this.#preview;
  }

  get csvExport() {
    return this.#csvExport;
  }

  get timer() {
    return this.#state.timer;
  }

  get preset() {
    return Engine.currentPreset(this.#state);
  }

  get task() {
    return Engine.currentTask(this.#state);
  }

  get phase() {
    return Engine.currentPhase(this.#state);
  }

  get isRunning() {
    return Engine.isRunning(this.#state);
  }

  get isPaused() {
    return Engine.isPaused(this.#state);
  }

  get isActive() {
    return Engine.isActive(this.#state);
  }

  get isBreak() {
    return Engine.isBreak(this.#state);
  }

  get isCountUp() {
    return Engine.isCountUp(this.#state);
  }

  get isLong() {
    return Engine.isLong(this.#state);
  }

  get elapsed() {
    return Engine.elapsed(this.#state, this.#now);
  }

  get remaining() {
    return Engine.remaining(this.#state, this.#now);
  }

  get liveSince(): number | undefined {
    const timer = Engine.activeTimer(this.#state);
    return timer && Engine.isRunning(this.#state) && timer.phase === "Focus"
      ? timer.startedAt
      : undefined;
  }

  get total() {
    return Engine.total(this.#state);
  }

  get fraction() {
    return Engine.fraction(this.#state, this.#now);
  }

  get clock() {
    return formatClock(
      this.isCountUp ? Math.floor(this.elapsed / 1000) : Math.ceil(this.remaining / 1000),
    );
  }

  get roundNo() {
    return Engine.roundNo(this.#state);
  }

  get nextRest() {
    return Engine.nextRest(this.#state);
  }

  get review(): SessionRecord | undefined {
    const id = Engine.reviewId(this.#state);
    return id === undefined ? undefined : this.#state.log.find((row) => row.id === id);
  }

  get todayMs() {
    return todayMs(this.#state, this.#today);
  }

  get goalProgress() {
    return goalProgress(this.#state, this.#today);
  }

  get room() {
    return this.#room;
  }

  get points() {
    return this.room.points;
  }

  get roomStage() {
    return this.room.stage;
  }

  get roster() {
    return roster;
  }

  get companion() {
    return companion(this.#state);
  }

  get pose() {
    return poseFor(this.#state, "plain");
  }

  get companionLine() {
    return companionLine(this.#state);
  }

  get newItem() {
    return newItem(this.#state);
  }

  get upcomingItems() {
    return upcomingItems(this.room.stage);
  }

  get blocked(): SessionHit | undefined {
    const hit = this.#blocked;
    return hit !== undefined && Engine.activeTimer(this.#state)?.startedAt === hit.startedAt
      ? hit
      : undefined;
  }

  get openAtLogin() {
    return this.#openAtLogin;
  }

  readonly poseIn = (scene: Scene) => poseFor(this.#state, scene);

  readonly itemStatus = (item: RoomItem) => itemStatus(item, this.room.stage);

  readonly taskById = (id: TaskId | null) => this.#state.tasks.find((task) => task.id === id);

  readonly sessionById = (id: SessionId) => this.#state.log.find((row) => row.id === id);

  readonly sessionsOn = (offset: number) => sessionsOn(this.#state.log, this.#today, offset);

  readonly dayTotals = (days: number) => dayTotals(this.#state.log, this.#today, days);

  readonly periodStats = (period: Period) => periodStats(this.#state, this.#today, period);

  readonly projectTotals = (period: Period) =>
    projectTotals(
      this.#state,
      dayTotals(this.#state.log, this.#today, periodDays[period]).flatMap((day) => day.sessions),
    );

  readonly taskMs = (id: TaskId) => taskMs(this.#state, id);

  readonly dailyRating = (offset: number) => dailyRating(this.#state, this.#today, offset);

  readonly habitWeek = (habit: Habit) => habitWeek(habit, this.#today);

  readonly habitStreak = (habit: Habit) => habitStreak(habit, this.#today);

  readonly csv = () => toCsv(this.#state);

  readonly startFocus = (taskId?: TaskId) => {
    this.#dispatch("startFocus", taskId ?? null);
  };

  readonly startBreak = (minutes?: number) => {
    this.#dispatch("startBreak", minutes ?? null);
  };

  readonly pause = () => {
    this.#dispatch("pause", null);
  };

  readonly resume = () => {
    this.#dispatch("resume", null);
  };

  readonly toggle = () => {
    if (Engine.isRunning(this.#state)) this.pause();
    else if (Engine.isPaused(this.#state)) this.resume();
    else if (!Engine.isAwaitingReview(this.#state)) this.startFocus();
  };

  readonly addTime = (minutes = 5) => {
    this.#dispatch("addTime", minutes);
  };

  readonly skip = () => {
    this.#dispatch("skip", null);
  };

  readonly endEarly = () => {
    this.#dispatch("endEarly", null);
  };

  readonly saveReview = (stars: number, note: string) => {
    this.#dispatch("saveReview", { stars, note });
  };

  readonly discardReview = () => {
    this.#dispatch("discardReview", null);
  };

  readonly dismissNotice = () => {
    this.#dispatch("dismissNotice", null);
  };

  readonly setMode = (mode: Mode) => {
    this.#dispatch("setMode", mode);
  };

  readonly choosePreset = (id: PresetId) => {
    this.#dispatch("choosePreset", id);
  };

  readonly addPreset = (draft: PresetDraft) =>
    Result.map(this.#dispatch("addPreset", draft), (created) => created.id);

  readonly updatePreset = (id: PresetId, draft: PresetDraft) =>
    Result.map(this.#dispatch("updatePreset", { id, draft }), () => undefined);

  readonly deletePreset = (id: PresetId) => {
    this.#dispatch("deletePreset", id);
  };

  readonly chooseTask = (id: TaskId | null) => {
    this.#dispatch("chooseTask", id);
  };

  readonly addTask = (draft: TaskDraft) =>
    Result.map(this.#dispatch("addTask", draft), (created) => created.id);

  readonly editTask = (id: TaskId, draft: Omit<TaskDraft, "step">) =>
    Result.map(this.#dispatch("editTask", { id, draft }), () => undefined);

  readonly deleteTask = (id: TaskId) => {
    this.#dispatch("deleteTask", id);
  };

  readonly toggleTask = (id: TaskId) => {
    this.#dispatch("toggleTask", id);
  };

  readonly addStep = (taskId: TaskId, text: string) =>
    Result.map(this.#dispatch("addStep", { taskId, text }), () => undefined);

  readonly toggleStep = (taskId: TaskId, stepId: StepId) => {
    this.#dispatch("toggleStep", { taskId, stepId });
  };

  readonly deleteStep = (taskId: TaskId, stepId: StepId) => {
    this.#dispatch("deleteStep", { taskId, stepId });
  };

  readonly addManualTime = (entry: TimeEntry) =>
    Result.map(this.#dispatch("addManualTime", entry), (created) => created.id);

  readonly editRecord = (id: SessionId, entry: TimeEntry) =>
    Result.map(this.#dispatch("editRecord", { id, entry }), (created) => created.id);

  readonly setRecordDetails = (id: SessionId, stars: number, note: string) => {
    this.#dispatch("setRecordDetails", { id, stars, note });
  };

  readonly deleteRecord = (id: SessionId) => {
    this.#dispatch("deleteRecord", id);
  };

  readonly rateDay = (offset: number, rating: Rating) => {
    this.#dispatch("rateDay", { offset, rating });
  };

  readonly addHabit = (name: string) =>
    Result.map(this.#dispatch("addHabit", name), (created) => created.id);

  readonly toggleHabit = (id: HabitId) => {
    this.#dispatch("toggleHabit", id);
  };

  readonly deleteHabit = (id: HabitId) => {
    this.#dispatch("deleteHabit", id);
  };

  readonly updateSettings = (patch: SettingsPatch) => {
    if (Preview.$is("Mix")(this.#preview)) this.#preview = Preview.None();
    this.#dispatch("updateSettings", patch);
  };

  readonly setFast = (fast: boolean) => {
    this.#dispatch("setFast", fast);
  };

  readonly choosePet = (pet: Pet) => {
    this.#dispatch("choosePet", pet);
  };

  readonly celebrate = () => {
    this.#dispatch("celebrate", null);
  };

  readonly previewSound = (channel: SoundChannel) => {
    this.#previewEnd?.interruptUnsafe();
    this.#preview = Preview.Channel({ channel, until: this.#time() + channelPreviewMs });
    this.#previewEnd = this.#fork(
      Effect.sleep(channelPreviewMs).pipe(
        Effect.andThen(
          Effect.sync(() => {
            this.#previewEnd = undefined;
            this.#preview = Preview.None();
            this.#syncSound();
          }),
        ),
      ),
    );
    this.#syncSound();
  };

  readonly previewMix = (mix: SoundMix) => {
    this.#previewEnd?.interruptUnsafe();
    this.#previewEnd = undefined;
    this.#preview = Preview.Mix({ mix });
    this.#syncSound();
  };

  readonly dismissBlocked = () => {
    this.#blocked = undefined;
  };

  readonly exportCsv = () => {
    if (CsvExport.$is("Saving")(this.#csvExport)) return;
    const text = toCsv(this.#state);
    this.#csvExport = CsvExport.Saving();
    this.#fork(
      Effect.flatMap(Effect.service(Companion), (client) => client.saveCsv(text)).pipe(
        Effect.map((saved) => (saved ? CsvExport.Saved() : CsvExport.Cancelled())),
        Effect.catchTag("IpcError", (error) =>
          Effect.logError("Could not export the CSV file", error).pipe(
            Effect.as(CsvExport.Failed()),
          ),
        ),
        Effect.map((done) => {
          this.#csvExport = done;
        }),
      ),
    );
  };

  readonly clearCsvExport = () => {
    this.#csvExport = CsvExport.Idle();
  };

  readonly clearAllData = () => {
    this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.clearData));
  };

  readonly setOpenAtLogin = (on: boolean) => {
    this.#fork(
      Effect.flatMap(Effect.service(Companion), (client) => client.setOpenAtLogin(on)).pipe(
        Effect.catchTag("IpcError", (error) =>
          Effect.logError("Could not change open at login", error).pipe(
            Effect.as(this.#openAtLogin),
          ),
        ),
        Effect.map((actual) => {
          this.#openAtLogin = actual;
        }),
      ),
    );
  };

  readonly openMini = () => {
    this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.openMini));
  };

  readonly closeMini = () => {
    this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.closeMini));
  };

  readonly showReview = () => {
    this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.showReview));
  };

  readonly onShowReview = (listener: () => void): Unsubscribe => {
    this.#reviewListeners.add(listener);
    return () => {
      this.#reviewListeners.delete(listener);
    };
  };

  readonly setAlwaysOnTop = (onTop: boolean) => {
    this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.setAlwaysOnTop(onTop)));
  };

  readonly runFork = <A>(effect: Effect.Effect<A>): Fiber.Fiber<A> | undefined =>
    this.#fork(effect);

  readonly connect = (
    api: CompanionApi,
    role: WindowRole,
    sound: Layer.Layer<Sound> = Sound.silent,
  ): Effect.Effect<void, IpcError, Scope.Scope> =>
    Layer.build(rendererLayer(api, sound)).pipe(
      Effect.tap((context) =>
        Effect.acquireRelease(
          Effect.sync(() => this.#attach(context, role)),
          () => Effect.sync(() => this.#detach()),
        ),
      ),
      Effect.map((context) => ({ context, client: Context.get(context, Companion) })),
      Effect.tap(({ client }) => this.#listen(client, role)),
      Effect.flatMap(({ context, client }) =>
        this.#load(client).pipe(Effect.provideContext(context)),
      ),
    );

  #attach(context: Context.Context<RendererServices>, role: WindowRole) {
    this.#context = context;
    this.#role = role;
  }

  #detach() {
    this.#stop();
    this.#previewEnd?.interruptUnsafe();
    this.#previewEnd = undefined;
    this.#context = undefined;
  }

  #listen(client: CompanionClient, role: WindowRole) {
    return Effect.all(
      [
        listen(client.changes, (snapshot) => this.#receive(snapshot)),
        listen(client.blocked, (hit) => {
          this.#blocked = hit;
        }),
        listen(client.watcher, (watcher) => {
          this.#protection = watcher;
        }),
        role === "main"
          ? listen(client.commands, (command) => this.#command(command))
          : Effect.void,
      ],
      { discard: true },
    );
  }

  #load(client: CompanionClient) {
    return Effect.all([
      client.snapshot,
      client.openAtLogin,
      client.protection,
      Clock.currentTimeMillis,
    ]).pipe(
      Effect.withLogSpan("connect"),
      Effect.map(([snapshot, openAtLogin, protection, now]) => {
        this.#openAtLogin = openAtLogin;
        this.#protection = protection;
        this.#receive(snapshot, now);
      }),
    );
  }

  readonly #command = (command: ShellCommand) => {
    if (command.kind === "chime")
      this.#do(Effect.flatMap(Effect.service(Sound), (sound) => sound.chime));
    else for (const listener of this.#reviewListeners) listener();
  };

  #fork<A>(effect: Effect.Effect<A, never, RendererServices>): Fiber.Fiber<A> | undefined {
    return this.#context ? Effect.runForkWith(this.#context)(effect) : undefined;
  }

  #do(effect: Effect.Effect<void, never, RendererServices>) {
    if (this.#context) Effect.runSyncWith(this.#context)(effect);
  }

  #time() {
    return this.#context ? Effect.runSyncWith(this.#context)(Clock.currentTimeMillis) : this.#now;
  }

  #receive(snapshot: Snapshot, now = this.#time()) {
    this.#state = snapshot.state;
    this.#revision = snapshot.revision;
    this.#storage = snapshot.storage;
    this.#now = now;
    this.#schedule();
  }

  #dispatch<N extends IntentName>(name: N, input: IntentInput<N>): IntentOutput<N> {
    const ids: Array<string> = [];
    const env: Engine.Env = {
      now: this.#time(),
      newId: () => {
        const id = crypto.randomUUID();
        ids.push(id);
        return id;
      },
    };
    const ran = runIntent(this.#state, name, input, env);
    this.#now = env.now;
    if (ran.next !== ran.settled) {
      const envelope = {
        name,
        input: $state.snapshot(input),
        expect: ran.expect,
        now: env.now,
        ids,
        revision: this.#revision,
      };
      this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.send(envelope)));
      this.#revision += 1;
    }
    if (ran.next !== this.#state) this.#state = ran.next;
    this.#schedule();
    return ran.output;
  }

  #schedule() {
    this.#syncSound();
    if (Engine.isRunning(this.#state)) this.#start();
    else this.#stop();
  }

  #syncSound() {
    const scene = sceneOf(this.#state, this.#preview);
    this.#do(Effect.flatMap(Effect.service(Sound), (sound) => sound.sync(scene)));
  }

  #start() {
    if (this.#ticker !== undefined) return;
    this.#ticker = this.#fork(
      Effect.sleep(nextTickMs(this.#state, this.#time())).pipe(
        Effect.andThen(Effect.sync(this.#tick)),
      ),
    );
  }

  readonly #tick = () => {
    this.#ticker = undefined;
    this.#now = this.#time();
    this.#schedule();
  };

  #stop() {
    this.#ticker?.interruptUnsafe();
    this.#ticker = undefined;
  }
}

export const app = new AppStore();
