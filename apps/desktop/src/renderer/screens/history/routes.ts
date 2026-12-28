import type { RouteDefs } from "../shell/route-def.ts";
import LogScreen from "./log/LogScreen.svelte";
import ProjectsScreen from "./reports/ProjectsScreen.svelte";
import ReportsScreen from "./reports/ReportsScreen.svelte";

export const historyRoutes = {
  log: { title: "Time log", screen: () => LogScreen },
  details: { title: "Session", parent: "log", screen: () => LogScreen },
  "add-time": { title: "Add time", parent: "log", screen: () => LogScreen },
  week: { title: "Reports", screen: () => ReportsScreen },
  projects: { title: "Projects", parent: "week", screen: () => ProjectsScreen },
} as const satisfies RouteDefs;
