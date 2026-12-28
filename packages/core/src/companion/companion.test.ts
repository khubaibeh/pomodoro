import { describe, expect, it } from "vite-plus/test";
import {
  celebrate,
  choosePet,
  companionLine,
  newItem,
  poseFor,
  roomProgress,
  upcomingItems,
} from "./companion.ts";
import {
  type AppState,
  type SessionRecord,
  breakOverTimer,
  initialState,
  minute,
  SessionId,
} from "../model/model.ts";
import { type Env, endEarly, pause, startBreak, startFocus } from "../timer/timer.ts";
import { addTask } from "../planning/tasks.ts";
import { Result } from "effect";

const t0 = new Date(2026, 11, 28, 9, 0).getTime();

let count = 0;

const at = (offset: number): Env => ({ now: t0 + offset, newId: () => `id-${++count}` });

const focusMinutes = (minutes: number): SessionRecord => ({
  id: SessionId.make(`row-${++count}`),
  taskId: null,
  start: t0,
  end: t0 + minutes * minute,
  ms: minutes * minute,
  status: "Completed",
  planned: minutes * minute,
  stars: 0,
  note: "",
  mode: "Pomodoro",
  fast: false,
});

const withMinutes = (minutes: number): AppState => ({
  ...initialState,
  log: [focusMinutes(minutes)],
});

describe("room progress", () => {
  it("turns points into stages and items", () => {
    expect(roomProgress(initialState)).toMatchObject({
      points: 0,
      stage: 1,
      toNextStage: 120,
      owned: [],
      next: { id: "plant", stage: 2 },
    });
    const progress = roomProgress(withMinutes(500));
    expect(progress).toMatchObject({ points: 500, stage: 5, stagePoints: 20, toNextStage: 100 });
    expect(progress.owned.map((item) => item.id)).toEqual(["plant", "bookshelf"]);
    expect(progress.next?.id).toBe("lamp");
    expect(roomProgress(withMinutes(2000)).next).toBeUndefined();
  });

  it("lists the last owned item and the next two", () => {
    expect(upcomingItems(1).map((item) => item.id)).toEqual(["plant", "bookshelf", "lamp"]);
    expect(upcomingItems(5).map((item) => item.id)).toEqual(["bookshelf", "lamp", "clock"]);
  });

  it("announces a new item once", () => {
    expect(newItem(withMinutes(100))).toBeUndefined();
    const reached = withMinutes(250);
    expect(newItem(reached)?.name).toBe("Window plant");
    expect(newItem(celebrate(reached))).toBeUndefined();
    expect(newItem({ ...celebrate(reached), log: [focusMinutes(500)] })?.name).toBe("Bookshelf");
  });
});

describe("poses", () => {
  it("follows the timer", () => {
    const added = addTask(initialState, at(0), {
      name: "Write",
      project: "",
      due: "17:00",
      step: "",
    });
    const planned = Result.isSuccess(added) ? added.success.state : initialState;
    const focus = startFocus(planned, at(0));
    expect(poseFor(initialState, "plain")).toBe("wave");
    expect(poseFor(planned, "plain")).toBe("idle");
    expect(poseFor(planned, "greet")).toBe("wave");
    expect(poseFor(focus, "plain")).toBe("focus");
    expect(poseFor(pause(focus, at(minute)), "plain")).toBe("paused");
    expect(poseFor(startBreak(planned, at(0)), "plain")).toBe("break");
    expect(poseFor(endEarly(focus, at(minute)), "plain")).toBe("complete");
    expect(poseFor({ ...planned, timer: breakOverTimer }, "plain")).toBe("wave");
    expect(poseFor(planned, "celebrate")).toBe("complete");
  });

  it("uses the chosen pet in its lines", () => {
    const moss = choosePet(initialState, "moss");
    expect(companionLine(moss)).toBe("Moss is ready when you are");
    expect(companionLine(startFocus(moss, at(0)))).toBe("Moss is working beside you");
  });
});
