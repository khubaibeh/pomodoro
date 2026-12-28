import type { RouteDefs } from "../shell/route-def.ts";
import CustomPresetScreen from "./CustomPresetScreen.svelte";
import PresetsScreen from "./PresetsScreen.svelte";
import ProtectionScreen from "./ProtectionScreen.svelte";
import SoundScreen from "./SoundScreen.svelte";

export const setupRoutes = {
  presets: { title: "Presets", screen: () => PresetsScreen },
  custom: { title: "New preset", parent: "presets", screen: () => CustomPresetScreen },
  sound: { title: "Sound mix", screen: () => SoundScreen },
  protection: { title: "Focus protection", parent: "settings", screen: () => ProtectionScreen },
} as const satisfies RouteDefs;
