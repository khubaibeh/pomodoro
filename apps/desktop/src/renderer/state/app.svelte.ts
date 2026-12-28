import type { BlockedHit } from "@pomodoro/core/blocking";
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
  Timer,
  initialState,
} from "@pomodoro/core/model";
import { type PresetDraft } from "@pomodoro/core/presets";
import { type TaskDraft } from "@pomodoro/core/tasks";
import {
  type IntentInput,
  type IntentName,
  type IntentOutput,
  type SettingsPatch,
  intents,
  settleFor,
} from "@pomodoro/core/intent";
import * as Engine from "@pomodoro/core/timer";
import { Clock, Effect, type Fiber, ManagedRuntime, Result, Stream } from "effect";
import type { CompanionApi, ShellCommand, Snapshot, Unsubscribe } from "../../preload/api.ts";
import type { SoundChannel, SoundPort } from "../audio/sound.ts";
import {
  Companion,
  type IpcError,
  type RendererServices,
  Sound,
  rendererLayer,
} from "./runtime.ts";

export type WindowRole = "main" | "mini";

export type { SettingsPatch };

const fastTickMs = 250;

const nextTickMs = (state: AppState, now: number) =>
  Engine.speed(state) > 1 ? fastTickMs : 1005 - (Engine.elapsed(state, now) % 1000);

const silence: SoundPort = {
  sync: () => undefined,
  preview: () => undefined,
  chime: () => undefined,
  dispose: () => undefined,
};

class AppStore {
  #state = $state.raw<AppState>(initialState);
  #now = $state(Date.now());
  #today = $derived(startOfDay(this.#now));
  #room = $derived(roomProgress(this.#state));
  #runtime: ManagedRuntime.ManagedRuntime<RendererServices, never> | undefined;
  #role: WindowRole = "main";
  #revision = 0;
  #ticker: Fiber.Fiber<void> | undefined;
  #blocked = $state<BlockedHit | undefined>();
  #openAtLogin = $state(false);
  #reviewListeners = new Set<() => void>();
  #preview: SoundMix | undefined;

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

  get notice() {
    return this.#state.notice;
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
    const timer = this.#state.timer;
    return Timer.guards.Running(timer) && timer.phase === "Focus" ? timer.startedAt : undefined;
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
    return this.#state.log.find((row) => row.id === this.#state.review);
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

  get blocked() {
    return this.#blocked;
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
    this.#dispatch("toggle", null);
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
    const volume = this.#state.settings.mix[channel];
    this.#do(Effect.map(Effect.service(Sound), (sound) => sound.preview(channel, volume)));
  };

  readonly previewMix = (mix: SoundMix) => {
    this.#preview = mix;
    this.#syncSound();
  };

  readonly endPreview = () => {
    if (this.#preview === undefined) return;
    this.#preview = undefined;
    this.#syncSound();
  };

  readonly dismissBlocked = () => {
    this.#blocked = undefined;
  };

  readonly exportCsv = async () => {
    const text = toCsv(this.#state);
    return this.#ask(
      Effect.flatMap(Effect.service(Companion), (client) => client.saveCsv(text)),
      false,
    );
  };

  readonly clearAllData = () => {
    this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.clearData));
  };

  readonly setOpenAtLogin = async (on: boolean) => {
    this.#openAtLogin = await this.#ask(
      Effect.flatMap(Effect.service(Companion), (client) => client.setOpenAtLogin(on)),
      this.#openAtLogin,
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

  readonly runFork = <A, E>(
    effect: Effect.Effect<A, E, RendererServices>,
  ): Fiber.Fiber<A, E> | undefined => this.#runtime?.runFork(effect);

  readonly connect = async (api: CompanionApi, role: WindowRole, sound: SoundPort = silence) => {
    const runtime = ManagedRuntime.make(rendererLayer(api, sound));
    this.#runtime = runtime;
    this.#role = role;
    const listening = runtime.runFork(
      Effect.flatMap(Effect.service(Companion), (client) =>
        Effect.all(
          [
            Stream.runForEach(client.changes, (snapshot) =>
              Effect.sync(() => this.#receive(snapshot)),
            ),
            Stream.runForEach(client.blocked, (hit) =>
              Effect.sync(() => {
                this.#blocked = hit;
              }),
            ),
            role === "main"
              ? Stream.runForEach(client.commands, (command) =>
                  Effect.sync(() => this.#command(command)),
                )
              : Effect.void,
          ],
          { concurrency: "unbounded", discard: true },
        ),
      ),
    );
    const opened = await runtime.runPromise(
      Effect.flatMap(Effect.service(Companion), (client) =>
        Effect.all([client.snapshot, client.openAtLogin]),
      ).pipe(Effect.withLogSpan("connect")),
    );
    const [snapshot, openAtLogin] = opened;
    this.#state = snapshot.state;
    this.#revision = snapshot.revision;
    this.#openAtLogin = openAtLogin;
    this.#dispatch("settle", null);
    return () => {
      listening.interruptUnsafe();
      this.#stop();
      this.#runtime = undefined;
      void runtime.dispose();
    };
  };

  readonly #command = (command: ShellCommand) => {
    if (command.kind === "start") this.#dispatch("startFocus", null);
    else if (command.kind === "toggle") this.toggle();
    else if (command.kind === "skip") this.skip();
    else if (command.kind === "review") for (const listener of this.#reviewListeners) listener();
    else if (command.kind === "settle") this.#dispatch("settle", null);
    else this.#dispatch("pauseFocus", command.at);
  };

  #do(effect: Effect.Effect<void, never, RendererServices>) {
    this.#runtime?.runSync(effect);
  }

  async #ask<A>(effect: Effect.Effect<A, IpcError, RendererServices>, fallback: A) {
    const runtime = this.#runtime;
    if (!runtime) return fallback;
    return runtime.runPromise(
      effect.pipe(
        Effect.catchTag("IpcError", (error) =>
          Effect.logError("A call to the app failed", error).pipe(
            Effect.annotateLogs({ call: error.call }),
            Effect.as(fallback),
          ),
        ),
      ),
    );
  }

  #time() {
    return this.#runtime ? this.#runtime.runSync(Clock.currentTimeMillis) : Date.now();
  }

  #receive(snapshot: Snapshot) {
    this.#preview = undefined;
    this.#state = snapshot.state;
    this.#revision = snapshot.revision;
    this.#now = this.#time();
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
    this.#preview = undefined;
    const before = this.#state;
    const definition = intents[name];
    const output = definition.run(before, env, input);
    const changed = definition.next(output, before);
    const next = settleFor(this.#role, changed, env);
    this.#now = env.now;
    if (next !== changed) this.#announce(changed, next);
    if (next !== before) {
      this.#state = next;
      const envelope = {
        name,
        input: $state.snapshot(input),
        now: env.now,
        ids,
        revision: this.#revision,
      };
      this.#do(Effect.flatMap(Effect.service(Companion), (client) => client.send(envelope)));
      this.#revision += 1;
    }
    this.#schedule();
    return output;
  }

  #announce(before: AppState, after: AppState) {
    const phase = Engine.currentPhase(before);
    const task = Engine.currentTask(before);
    const silent = after.settings.quiet;
    const notice =
      phase === "Break"
        ? { title: "Break over", body: "Ready for the next round?", silent }
        : {
            title: "Focus complete",
            body: task
              ? `${task.name} is done for this round. Time for a break.`
              : "Time for a break.",
            silent,
          };
    this.#do(
      Effect.gen(function* () {
        if (!silent) (yield* Sound).chime();
        yield* (yield* Companion).notify(notice);
      }),
    );
  }

  #schedule() {
    this.#syncSound();
    if (Engine.isRunning(this.#state)) this.#start();
    else this.#stop();
  }

  #syncSound() {
    const state = this.#state;
    const scene = {
      playing:
        Engine.isRunning(state) &&
        (Engine.currentPhase(state) === "Focus" || !state.settings.soundFocusOnly),
      mix: this.#preview ?? state.settings.mix,
    };
    this.#do(Effect.map(Effect.service(Sound), (sound) => sound.sync(scene)));
  }

  #start() {
    if (this.#ticker !== undefined || !this.#runtime) return;
    this.#ticker = this.#runtime.runFork(
      Effect.sleep(nextTickMs(this.#state, this.#time())).pipe(
        Effect.andThen(Effect.sync(this.#tick)),
      ),
    );
  }

  readonly #tick = () => {
    this.#ticker = undefined;
    if (this.#role === "main" && Engine.isDue(this.#state, this.#time()))
      this.#dispatch("settle", null);
    else this.#now = this.#time();
    this.#schedule();
  };

  #stop() {
    this.#ticker?.interruptUnsafe();
    this.#ticker = undefined;
  }
}

export const app = new AppStore();
