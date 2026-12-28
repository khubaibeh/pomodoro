import type { RouteDefs } from "../shell/route-def.ts";
import ReviewScreen from "./review/ReviewScreen.svelte";
import TimerScreen from "./TimerScreen.svelte";

export const sessionRoutes = {
  timer: { title: "Timer", screen: () => TimerScreen },
  review: { title: "Session review", parent: "timer", screen: () => ReviewScreen },
} as const satisfies RouteDefs;
