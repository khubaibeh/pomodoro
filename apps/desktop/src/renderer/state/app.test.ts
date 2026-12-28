import { type Envelope, replay } from "@pomodoro/core/intent";
import { type AppState, PresetId, StepId, initialState } from "@pomodoro/core/model";
import { Storage } from "@pomodoro/core/status";
import * as Engine from "@pomodoro/core/timer";
import { Effect, Exit, Layer, Result, Scope } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { CompanionApi, SessionHit, ShellCommand, Snapshot } from "../../preload/api.ts";
import { Sound, type SoundScene } from "../audio/sound.ts";
import { type WindowRole, app } from "./app.svelte.ts";

const focusMs = 10_000;

const writable = Storage.cases.Writable.make({});

const start: AppState = {
  ...initialState,
  presetId: PresetId.make("quick-start"),
  settings: { ...initialState.settings, fast: true },
};

const makeApi = (state: AppState, fixedNow?: number) => {
  const changes = new Set<(snapshot: Snapshot) => void>();
  const commands = new Set<(command: ShellCommand) => void>();
  const blocked = new Set<(hit: SessionHit) => void>();
  const sent: Array<Envelope> = [];
  const calls = { showReview: 0, openMini: 0 };
  const api: CompanionApi = {
    fixedNow,
    loadSnapshot: () => Promise.resolve({ state, revision: 0, storage: writable }),
    send: (envelope) => sent.push(envelope),
    clearData: () => undefined,
    onStateChange: (listener) => {
      changes.add(listener);
      return () => changes.delete(listener);
    },
    onCommand: (listener) => {
      commands.add(listener);
      return () => commands.delete(listener);
    },
    onBlocked: (listener) => {
      blocked.add(listener);
      return () => blocked.delete(listener);
    },
    getProtection: () => Promise.resolve({ _tag: "Off" }),
    onProtection: () => () => undefined,
    log: () => undefined,
    openMini: () => {
      calls.openMini += 1;
    },
    closeMini: () => undefined,
    showReview: () => {
      calls.showReview += 1;
    },
    setAlwaysOnTop: () => undefined,
    saveCsv: () => Promise.resolve(false),
    getOpenAtLogin: () => Promise.resolve(false),
    setOpenAtLogin: (on) => Promise.resolve(on),
  };
  const emitChange = (next: AppState, revision: number, storage: Storage = writable) => {
    for (const listener of changes) listener({ state: next, revision, storage });
  };
  const emitCommand = (command: ShellCommand) => {
    for (const listener of commands) listener(command);
  };
  const emitBlocked = (hit: SessionHit) => {
    for (const listener of blocked) listener(hit);
  };
  return {
    api,
    sent,
    calls,
    emitChange,
    emitCommand,
    emitBlocked,
    listening: () => commands.size,
  };
};

const replayAll = (from: AppState, sent: ReadonlyArray<Envelope>) =>
  sent.reduce((state, envelope) => {
    const replayed = replay(state, envelope, () => {
      throw new Error("the envelope ran out of ids");
    });
    if (!replayed.accepted) throw new Error(`main rejected ${envelope.name}`);
    return replayed.state;
  }, from);

const makeSound = () => {
  const scenes: Array<SoundScene> = [];
  const counts = { chime: 0 };
  const layer = Layer.succeed(Sound, {
    sync: (scene) =>
      Effect.sync(() => {
        scenes.push(scene);
      }),
    chime: Effect.sync(() => {
      counts.chime += 1;
    }),
  });
  return { layer, scenes, counts, playing: () => scenes.at(-1)?.playing };
};

let scope: Scope.Closeable | undefined;

const disconnect = async () => {
  if (scope) await Effect.runPromise(Scope.close(scope, Exit.void));
  scope = undefined;
};

const open = async (role: WindowRole, state: AppState = start, fixedNow?: number) => {
  const fake = makeApi(state, fixedNow);
  const audio = makeSound();
  const opened = Scope.makeUnsafe();
  scope = opened;
  await Effect.runPromise(
    app
      .connect(fake.api, role, role === "main" ? audio.layer : Sound.silent)
      .pipe(Scope.provide(opened)),
  );
  return { ...fake, ...audio };
};

const pass = (ms: number) => vi.advanceTimersByTime(ms + 500);

const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9, 0) });
});

afterEach(async () => {
  await disconnect();
  vi.useRealTimers();
});

describe("review hand-off", () => {
  it("asks main to show the review from the mini view", async () => {
    const mini = await open("mini");
    app.showReview();
    expect(mini.calls.showReview).toBe(1);
    expect(mini.listening()).toBe(0);
  });

  it("tells review listeners in main and stops after unsubscribe", async () => {
    const main = await open("main");
    const seen = vi.fn();
    const stop = app.onShowReview(seen);
    main.emitCommand({ kind: "review" });
    await flush();
    stop();
    main.emitCommand({ kind: "review" });
    await flush();
    expect(seen).toHaveBeenCalledTimes(1);
  });
});

describe("main owns the finish", () => {
  it("waits at zero for main instead of finishing the focus itself", async () => {
    const mini = await open("main");
    app.startFocus();
    pass(focusMs);
    expect(Engine.isRunning(app.state)).toBe(true);
    expect(app.remaining).toBe(0);
    expect(mini.sent).toHaveLength(1);
    expect(mini.counts.chime).toBe(0);
  });

  it("chimes only when main says so", async () => {
    const main = await open("main");
    main.emitCommand({ kind: "chime" });
    await flush();
    expect(main.counts.chime).toBe(1);
  });

  it("shows the review main settled and leaves it for an explicit choice", async () => {
    const main = await open("main");
    app.startFocus();
    const settled = Engine.settle(app.state, {
      now: Date.now() + focusMs + 1000,
      newId: () => "session",
    });
    main.emitChange(settled, 2);
    await flush();
    expect(app.isAwaitingReview).toBe(true);
    expect(app.review?.status).toBe("Completed");
    expect(app.display).toMatchObject({ _tag: "AwaitingReview" });
    app.toggle();
    expect(app.isAwaitingReview).toBe(true);
    expect(main.sent).toHaveLength(1);
    app.discardReview();
    expect(app.display).toMatchObject({ _tag: "Ready" });
    expect(main.sent.at(-1)?.expect).toEqual({
      tag: "AwaitingReview",
      startedAt: null,
      review: "session",
    });
  });

  it("settles an overdue timer before the intent and sends what main can replay", async () => {
    const main = await open("main");
    app.startFocus();
    pass(focusMs + 1000);
    app.discardReview();
    expect(app.display).toMatchObject({ _tag: "Ready" });
    expect(app.log).toHaveLength(1);
    expect(replayAll(start, main.sent)).toEqual(app.state);
  });
});

describe("explicit timer states", () => {
  it("names each idle state", async () => {
    const main = await open("main");
    expect(app.display).toMatchObject({ _tag: "Ready" });
    expect(app.phaseLabel).toBe("Ready");
    main.emitChange({ ...start, timer: { _tag: "BreakOver" } }, 1);
    await flush();
    expect(app.isBreakOver).toBe(true);
    expect(app.notice).toBe("BreakOver");
    expect(app.phaseLabel).toBe("Break over");
    app.dismissNotice();
    expect(app.display).toMatchObject({ _tag: "Ready" });
  });

  it("offers skip only when there is somewhere to go", async () => {
    await open("main");
    expect(app.canSkip).toBe(false);
    app.startFocus();
    expect(app.canSkip).toBe(true);
    expect(app.nextOnSkip).toBe("Break");
    app.setMode("Stopwatch");
    expect(app.state.mode).toBe(start.mode);
  });

  it("keeps the plan of a running session when the preset changes", async () => {
    const main = await open("main");
    app.startFocus();
    const plan = app.plan;
    const sent = main.sent.length;
    app.choosePreset(PresetId.make("classic"));
    expect(app.state.presetId).toBe(start.presetId);
    expect(app.plan).toEqual(plan);
    expect(main.sent).toHaveLength(sent);
  });

  it("guards every timer intent with the timer it saw", async () => {
    const main = await open("main");
    app.startFocus();
    app.pause();
    const [first, second] = main.sent;
    expect(first?.expect).toEqual({ tag: "Ready", startedAt: null, review: null });
    expect(second?.expect?.tag).toBe("Running");
  });
});

describe("blocked apps", () => {
  it("shows a hit only during the session it came from", async () => {
    const main = await open("main");
    app.startFocus();
    const startedAt = Engine.activeTimer(app.state)?.startedAt ?? 0;
    main.emitBlocked({ category: "social", app: "Feeds", startedAt });
    await flush();
    expect(app.blocked?.app).toBe("Feeds");
    app.endEarly();
    expect(app.blocked).toBeUndefined();
    vi.advanceTimersByTime(1000);
    app.discardReview();
    app.startFocus();
    expect(app.blocked).toBeUndefined();
  });
});

describe("window roles", () => {
  it("takes changes from other windows without sending them back", async () => {
    const main = await open("main");
    const next: AppState = { ...start, round: 2 };
    main.emitChange(next, 5, Storage.cases.Memory.make({ cause: "test" }));
    await flush();
    expect(app.state).toBe(next);
    expect(app.storage).toMatchObject({ _tag: "Memory" });
    expect(main.sent).toEqual([]);
  });

  it("wakes once per shown second at normal speed", async () => {
    await open("main", initialState);
    app.startFocus();
    const before = app.clock;
    vi.advanceTimersByTime(1010);
    expect(app.clock).not.toBe(before);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("keeps the day fixed while the clock ticks", async () => {
    await open("main", initialState);
    app.startFocus();
    const day = app.today;
    vi.advanceTimersByTime(3010);
    expect(app.now).toBeGreaterThan(day + 9 * 60 * 60 * 1000);
    expect(app.today).toBe(day);
    expect(new Date(day).getHours()).toBe(0);
  });
});

describe("sound preview", () => {
  it("plays a previewed mix without saving it until settings change", async () => {
    const main = await open("main");
    const saved = start.settings.mix;
    const preview = { rain: 80, cafe: 10, brown: 0 };
    app.startFocus();
    const sent = main.sent.length;
    app.previewMix(preview);
    expect(main.scenes.at(-1)).toEqual({ playing: true, mix: preview, solo: undefined });
    pass(1000);
    expect(main.scenes.at(-1)?.mix).toEqual(preview);
    expect(main.sent).toHaveLength(sent);
    expect(app.settings.mix).toEqual(saved);
    app.updateSettings({ mix: { ...saved, rain: 60 } });
    expect(main.scenes.at(-1)?.mix).toEqual({ ...saved, rain: 60 });
    expect(app.preview).toMatchObject({ _tag: "None" });
    expect(main.sent).toHaveLength(sent + 1);
  });

  it("plays one channel alone for a moment", async () => {
    const main = await open("main");
    app.previewSound("rain");
    expect(main.scenes.at(-1)?.solo?.channel).toBe("rain");
    await vi.advanceTimersByTimeAsync(3000);
    expect(main.scenes.at(-1)?.solo).toBeUndefined();
    expect(app.preview).toMatchObject({ _tag: "None" });
  });
});

describe("live session", () => {
  it("gives the start of a running focus and nothing otherwise", async () => {
    await open("main");
    expect(app.liveSince).toBeUndefined();
    const at = Date.now();
    app.startFocus();
    expect(app.liveSince).toBe(at);
    app.pause();
    expect(app.liveSince).toBeUndefined();
    app.resume();
    expect(app.liveSince).toBe(at);
    app.endEarly();
    app.discardReview();
    app.startBreak();
    expect(app.isBreak).toBe(true);
    expect(app.liveSince).toBeUndefined();
  });
});

describe("intents to main", () => {
  it("sends intents that main replays to the same state", async () => {
    const main = await open("main", initialState);
    const added = app.addTask({ name: "Plan", project: "", due: "17:00", step: "First" });
    if (Result.isFailure(added)) throw new Error("expected a task");
    app.toggleStep(added.success, app.state.tasks[0]?.steps[0]?.id ?? StepId.make("none"));
    app.updateSettings({ dark: true });
    app.startFocus(added.success);
    vi.advanceTimersByTime(2000);
    app.pause();
    expect(replayAll(initialState, main.sent)).toEqual(app.state);
  });

  it("numbers each change from the last snapshot", async () => {
    const main = await open("main", initialState);
    app.updateSettings({ dark: true });
    main.emitChange(app.state, 7);
    await flush();
    app.updateSettings({ dark: false });
    app.updateSettings({ dark: false });
    expect(main.sent.map((envelope) => envelope.revision)).toEqual([0, 7]);
  });

  it("does not send a change that fails", async () => {
    const main = await open("main", initialState);
    const added = app.addHabit("   ");
    expect(Result.isFailure(added)).toBe(true);
    expect(main.sent).toEqual([]);
  });
});

describe("fixed clock", () => {
  it("keeps the shown time when main fixes the clock", async () => {
    const fixedNow = new Date(2026, 11, 28, 11, 12).getTime();
    await open("main", initialState, fixedNow);
    app.startFocus();
    const shown = app.clock;
    vi.advanceTimersByTime(5000);
    expect(app.now).toBe(fixedNow);
    expect(app.time()).toBe(fixedNow);
    expect(app.clock).toBe(shown);
  });

  it("follows the system clock again after a plain connect", async () => {
    await open("main", initialState, 0);
    await disconnect();
    await open("main", initialState);
    expect(app.time()).toBe(Date.now());
  });
});

describe("sound gating", () => {
  it("plays only while focus runs by default", async () => {
    const main = await open("main");
    expect(main.playing()).toBe(false);
    app.startFocus();
    expect(main.playing()).toBe(true);
    app.pause();
    expect(main.playing()).toBe(false);
    app.endEarly();
    app.discardReview();
    app.startBreak();
    expect(main.playing()).toBe(false);
  });

  it("plays during breaks when focus-only is off", async () => {
    const main = await open("main");
    app.updateSettings({ soundFocusOnly: false });
    app.startBreak();
    expect(main.playing()).toBe(true);
  });

  it("passes the current mix to the engine", async () => {
    const main = await open("main");
    app.updateSettings({ mix: { rain: 10, cafe: 20, brown: 30 } });
    expect(main.scenes.at(-1)?.mix).toEqual({ rain: 10, cafe: 20, brown: 30 });
  });
});
