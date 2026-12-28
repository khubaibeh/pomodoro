import { type AppState, PresetId, StepId, initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Result } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { type Envelope, type Role, replay } from "@pomodoro/core/intent";
import type { CompanionApi, ShellCommand, ShellNotice, Snapshot } from "../../preload/api.ts";
import type { SoundPort, SoundScene } from "../audio/sound.ts";
import { type WindowRole, app } from "./app.svelte.ts";

const focusMs = 10_000;

const breakMs = 2_000;

const start: AppState = {
  ...initialState,
  presetId: PresetId.make("quick-start"),
  settings: { ...initialState.settings, fast: true },
};

const makeApi = (state: AppState, fixedNow?: number) => {
  const changes = new Set<(snapshot: Snapshot) => void>();
  const commands = new Set<(command: ShellCommand) => void>();
  const sent: Array<Envelope> = [];
  const notices: Array<ShellNotice> = [];
  const calls = { showReview: 0, openMini: 0 };
  const api: CompanionApi = {
    fixedNow,
    loadState: () => Promise.resolve(state),
    loadSnapshot: () => Promise.resolve({ state, revision: 0 }),
    send: (envelope) => sent.push(envelope),
    saveState: () => undefined,
    clearData: () => undefined,
    onStateChange: (listener) => {
      changes.add(listener);
      return () => changes.delete(listener);
    },
    onCommand: (listener) => {
      commands.add(listener);
      return () => commands.delete(listener);
    },
    onBlocked: () => () => undefined,
    notify: (notice) => notices.push(notice),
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
  const emitChange = (next: AppState, revision: number) => {
    for (const listener of changes) listener({ state: next, revision });
  };
  const emitCommand = (command: ShellCommand) => {
    for (const listener of commands) listener(command);
  };
  return { api, sent, notices, calls, emitChange, emitCommand, listening: () => commands.size };
};

const replayAll = (from: AppState, sent: ReadonlyArray<Envelope>, role: Role) =>
  sent.reduce(
    (state, envelope) =>
      replay(state, envelope, role, () => {
        throw new Error("the envelope ran out of ids");
      }),
    from,
  );

const makeSound = () => {
  const scenes: Array<SoundScene> = [];
  const counts = { chime: 0 };
  const sound: SoundPort = {
    sync: (scene) => scenes.push(scene),
    preview: () => undefined,
    chime: () => {
      counts.chime += 1;
    },
    dispose: () => undefined,
  };
  return { sound, scenes, counts, playing: () => scenes.at(-1)?.playing };
};

let disconnect: (() => void) | undefined;

const open = async (role: WindowRole, state: AppState = start, fixedNow?: number) => {
  const fake = makeApi(state, fixedNow);
  const audio = makeSound();
  disconnect = await app.connect(fake.api, role, role === "main" ? audio.sound : undefined);
  return { ...fake, ...audio };
};

const pass = (ms: number) => vi.advanceTimersByTime(ms + 500);

const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9, 0) });
});

afterEach(() => {
  disconnect?.();
  disconnect = undefined;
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

describe("notice flow", () => {
  it("records the focus, asks for a review and names the task", async () => {
    const main = await open("main");
    const added = app.addTask({ name: "Write report", project: "", due: "17:00", step: "" });
    app.startFocus(Result.getOrThrow(added));
    pass(focusMs);
    expect(Engine.isActive(app.state)).toBe(false);
    expect(app.review?.status).toBe("Completed");
    expect(main.notices).toEqual([
      {
        title: "Focus complete",
        body: "Write report is done for this round. Time for a break.",
        silent: true,
      },
    ]);
    expect(main.counts.chime).toBe(0);
    expect(replayAll(start, main.sent, "main")).toEqual(app.state);
  });

  it("chimes and shows break over when sound is on", async () => {
    const main = await open("main", { ...start, settings: { ...start.settings, quiet: false } });
    app.startBreak();
    pass(breakMs);
    expect(app.notice).toBe("BreakOver");
    expect(main.notices).toEqual([
      { title: "Break over", body: "Ready for the next round?", silent: false },
    ]);
    expect(main.counts.chime).toBe(1);
    app.dismissNotice();
    expect(app.notice).toBe(null);
  });
});

describe("window roles", () => {
  it("lets only main settle a finished timer", async () => {
    const mini = await open("mini");
    app.startFocus();
    pass(focusMs);
    expect(Engine.isRunning(app.state)).toBe(true);
    expect(app.remaining).toBe(0);
    expect(mini.notices).toEqual([]);
    expect(mini.sent).toHaveLength(1);
  });

  it("takes changes from other windows without saving them back", async () => {
    const main = await open("main");
    const next: AppState = { ...start, round: 2 };
    main.emitChange(next, 5);
    await flush();
    expect(app.state).toBe(next);
    expect(main.sent).toEqual([]);
  });

  it("pauses focus at the time main reports", async () => {
    const main = await open("main");
    app.startFocus();
    const at = Date.now() + 1000;
    pass(4000);
    main.emitCommand({ kind: "pauseFocus", at });
    await flush();
    expect(app.isPaused).toBe(true);
    expect(app.elapsed).toBe(1000 * Engine.fastSpeed);
  });

  it("settles when main says time is up, even if its own tick has not run", async () => {
    const main = await open("main");
    app.startFocus();
    vi.setSystemTime(Date.now() + focusMs + 1000);
    main.emitCommand({ kind: "settle" });
    await flush();
    expect(app.review?.status).toBe("Completed");
    expect(main.notices).toHaveLength(1);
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

  it("ignores a pause command during a break", async () => {
    const main = await open("main");
    app.startBreak();
    main.emitCommand({ kind: "pauseFocus", at: Date.now() });
    await flush();
    expect(app.isRunning).toBe(true);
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
    expect(main.scenes.at(-1)).toEqual({ playing: true, mix: preview });
    pass(1000);
    expect(main.scenes.at(-1)?.mix).toEqual(preview);
    expect(main.sent).toHaveLength(sent);
    expect(app.settings.mix).toEqual(saved);
    app.endPreview();
    expect(main.scenes.at(-1)?.mix).toEqual(saved);
    app.previewMix(preview);
    app.updateSettings({ mix: { ...saved, rain: 60 } });
    expect(main.scenes.at(-1)?.mix).toEqual({ ...saved, rain: 60 });
    expect(main.sent).toHaveLength(sent + 1);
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
    expect(replayAll(initialState, main.sent, "main")).toEqual(app.state);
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
    disconnect?.();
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
