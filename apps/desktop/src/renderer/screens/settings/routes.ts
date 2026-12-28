import type { RouteDefs } from "../shell/route-def.ts";
import PairScreen from "./PairScreen.svelte";
import SettingsScreen from "./SettingsScreen.svelte";
import UnlockScreen from "./UnlockScreen.svelte";

export const settingsRoutes = {
  settings: { title: "Settings", screen: () => SettingsScreen },
  pair: { title: "Link a phone", parent: "settings", screen: () => PairScreen },
  unlock: { title: "Full access", parent: "settings", screen: () => UnlockScreen },
} as const satisfies RouteDefs;
