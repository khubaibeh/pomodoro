import type { RouteDefs } from "../shell/route-def.ts";
import HabitsScreen from "./HabitsScreen.svelte";
import TodayScreen from "./TodayScreen.svelte";

export const planningRoutes = {
  today: { title: "Tasks", screen: () => TodayScreen },
  task: { title: "Task", parent: "today", screen: () => TodayScreen },
  "new-task": { title: "New task", parent: "today", screen: () => TodayScreen },
  habits: { title: "Habits", screen: () => HabitsScreen },
} as const satisfies RouteDefs;
