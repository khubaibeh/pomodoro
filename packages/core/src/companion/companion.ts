import { type AppState, type Pet, type SessionRecord, type Task, minute } from "../model/model.ts";
import { isActive, isAwaitingReview, isBreak, isBreakOver, isRunning } from "../timer/timer.ts";

export interface Companion {
  readonly id: Pet;
  readonly name: string;
}

export type Pose = "idle" | "focus" | "paused" | "break" | "complete" | "wave";

export type Scene = "plain" | "celebrate" | "greet";

export interface RoomItem {
  readonly id: string;
  readonly stage: number;
  readonly icon: string;
  readonly name: string;
}

export type ItemStatus = "owned" | "next" | "locked";

export interface RoomProgress {
  readonly points: number;
  readonly stage: number;
  readonly stagePoints: number;
  readonly toNextStage: number;
  readonly fraction: number;
  readonly owned: ReadonlyArray<RoomItem>;
  readonly next: RoomItem | undefined;
}

export const roster: ReadonlyArray<Companion> = [
  { id: "pip", name: "Pip" },
  { id: "moss", name: "Moss" },
  { id: "luma", name: "Luma" },
];

export const pointsPerStage = 120;

export const pointsPerTask = 5;

export const roomItems: ReadonlyArray<RoomItem> = [
  { id: "plant", stage: 2, icon: "leaf", name: "Window plant" },
  { id: "bookshelf", stage: 4, icon: "book", name: "Bookshelf" },
  { id: "lamp", stage: 6, icon: "lamp", name: "Desk lamp" },
  { id: "clock", stage: 7, icon: "clock", name: "Wall clock" },
  { id: "record-player", stage: 8, icon: "sound", name: "Record player" },
  { id: "lights", stage: 10, icon: "sparkle", name: "String lights" },
];

export const companion = (state: AppState): Companion =>
  roster.find((item) => item.id === state.settings.pet) ?? { id: "pip", name: "Pip" };

export const choosePet = (state: AppState, pet: Pet): AppState =>
  state.settings.pet === pet ? state : { ...state, settings: { ...state.settings, pet } };

export const poseFor = (state: AppState, scene: Scene): Pose => {
  if (scene === "celebrate" || isAwaitingReview(state)) return "complete";
  if (isActive(state) && !isRunning(state)) return "paused";
  if (isBreak(state)) return "break";
  if (isRunning(state)) return "focus";
  if (scene === "greet" || isBreakOver(state) || state.tasks.length === 0) return "wave";
  return "idle";
};

export const companionLine = (state: AppState): string => {
  const { name } = companion(state);
  if (isActive(state) && !isRunning(state)) return `${name} is waiting for you`;
  if (isBreak(state)) return `${name} is taking a tea break`;
  if (isRunning(state)) return `${name} is working beside you`;
  if (isBreakOver(state)) return `${name} is ready for the next round`;
  return `${name} is ready when you are`;
};

export interface PointsSource {
  readonly log: ReadonlyArray<Pick<SessionRecord, "status" | "ms">>;
  readonly tasks: ReadonlyArray<Pick<Task, "done">>;
}

export const earnedPoints = (state: PointsSource): number =>
  Math.floor(
    state.log
      .filter((row) => row.status === "Completed" || row.status === "Ended early")
      .reduce((acc, row) => acc + row.ms, 0) /
      minute +
      state.tasks.filter((task) => task.done).length * pointsPerTask,
  );

export const roomStage = (points: number): number => 1 + Math.floor(points / pointsPerStage);

export const roomProgress = (state: AppState): RoomProgress => {
  const points = earnedPoints(state);
  const stage = roomStage(points);
  const stagePoints = points % pointsPerStage;
  return {
    points,
    stage,
    stagePoints,
    toNextStage: pointsPerStage - stagePoints,
    fraction: stagePoints / pointsPerStage,
    owned: roomItems.filter((item) => item.stage <= stage),
    next: roomItems.find((item) => item.stage > stage),
  };
};

export const itemStatus = (item: RoomItem, stage: number): ItemStatus =>
  item.stage <= stage ? "owned" : item.stage === stage + 1 ? "next" : "locked";

export const upcomingItems = (stage: number): ReadonlyArray<RoomItem> => {
  const last = roomItems.findLast((item) => item.stage <= stage);
  return roomItems.filter((item) => item.stage >= (last?.stage ?? 0)).slice(0, 3);
};

export const newItem = (state: AppState): RoomItem | undefined => {
  const stage = roomStage(earnedPoints(state));
  return roomItems.findLast((item) => item.stage <= stage && item.stage > state.celebratedStage);
};

export const celebrate = (state: AppState): AppState => ({
  ...state,
  celebratedStage: Math.max(state.celebratedStage, roomStage(earnedPoints(state))),
});
