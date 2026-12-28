import { BrowserRuntime } from "@effect/platform-browser";
import { Effect } from "effect";
import { mount, unmount } from "svelte";
import type { CompanionApi } from "../preload/api.ts";
import "@fontsource-variable/inter";
import "./global.css";
import App from "./App.svelte";
import { makeSoundEngine } from "./audio/sound.ts";
import { app } from "./state/app.svelte.ts";

declare global {
  interface Window {
    readonly companion: CompanionApi;
  }
}

const program = Effect.gen(function* () {
  const role = window.location.hash.startsWith("#/mini") ? "mini" : "main";
  const sound = yield* Effect.acquireRelease(
    Effect.sync(() => (role === "main" ? makeSoundEngine() : undefined)),
    (engine) => Effect.sync(() => engine?.dispose()),
  );
  yield* Effect.acquireRelease(
    Effect.promise(() => app.connect(window.companion, role, sound)),
    (disconnect) => Effect.sync(disconnect),
  );
  yield* Effect.acquireRelease(
    Effect.sync(() => mount(App, { target: document.body })),
    (mounted) => Effect.promise(() => unmount(mounted)),
  );
  return yield* Effect.never;
}).pipe(Effect.scoped);

BrowserRuntime.runMain(program);
