import { BrowserRuntime } from "@effect/platform-browser";
import { Effect } from "effect";
import { mount, unmount } from "svelte";
import "./global.css";
import App from "./App.svelte";

const program = Effect.acquireRelease(
  Effect.sync(() => mount(App, { target: document.body })),
  (app) => Effect.promise(() => unmount(app)),
).pipe(Effect.andThen(Effect.never), Effect.scoped);

BrowserRuntime.runMain(program);
