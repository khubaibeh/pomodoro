import { BrowserRuntime } from "@effect/platform-browser";
import { Effect, Schema } from "effect";
import { mount, unmount } from "svelte";
import type { CompanionApi } from "../preload/api.ts";
import "@fontsource-variable/inter";
import "./global.css";
import App from "./App.svelte";
import { Sound } from "./audio/sound.ts";
import { app } from "./state/app.svelte.ts";

declare global {
  interface Window {
    readonly companion: CompanionApi;
  }
}

class UnmountError extends Schema.TaggedError<UnmountError, { readonly brand: unique symbol }>()(
  "UnmountError",
  { cause: Schema.Defect() },
) {}

const program = Effect.gen(function* () {
  const role = window.location.hash.startsWith("#/mini") ? "mini" : "main";
  yield* app.connect(window.companion, role, role === "main" ? Sound.layer : Sound.silent);
  yield* Effect.acquireRelease(
    Effect.sync(() => mount(App, { target: document.body })),
    (mounted) =>
      Effect.tryPromise({
        try: () => unmount(mounted),
        catch: (cause) => new UnmountError({ cause }),
      }).pipe(
        Effect.catchTag("UnmountError", (error) => Effect.logWarning("Could not unmount", error)),
      ),
  );
  return yield* Effect.never;
}).pipe(Effect.scoped);

BrowserRuntime.runMain(program);
