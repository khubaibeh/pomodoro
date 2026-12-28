import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { markPng } from "../src/main/status/icon.ts";

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory("build", { recursive: true });
  yield* fs.writeFile("build/icon.png", markPng(256, { tone: "brand", filled: 0 }));
  yield* Effect.logInfo("Wrote the app icon").pipe(Effect.annotateLogs({ path: "build/icon.png" }));
}).pipe(Effect.provide(NodeServices.layer));

NodeRuntime.runMain(program);
