import type { RouteDefs } from "../shell/route-def.ts";
import RoomScreen from "./RoomScreen.svelte";

export const companionRoutes = {
  room: { title: "Room", screen: () => RoomScreen },
} as const satisfies RouteDefs;
