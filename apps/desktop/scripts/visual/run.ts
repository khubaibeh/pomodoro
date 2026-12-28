import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { makeSeedState } from "@pomodoro/core/seed";
import { Cause, Console, Effect, Exit, FileSystem, Schedule, Schema } from "effect";
import { ChildProcess } from "effect/process";
import { randomUUID } from "node:crypto";
import * as NodePath from "node:path";
import type { AppState } from "@pomodoro/core/model";
import { type Running, appDir, launch, withProfile } from "../e2e/harness/app.ts";
import type { Page } from "../e2e/harness/cdp.ts";
import { designsDir, frameSize, openDesigns, shootApp, shootDesign } from "./capture.ts";
import { compare } from "./diff.ts";
import { type Pair, pairs } from "./pairs.ts";
import { decodePng, encodePng } from "./png.ts";
import { type Result, isOver, renderReport, worstFirst } from "./report.ts";

class VisualFailed extends Schema.TaggedError<VisualFailed, { readonly brand: unique symbol }>()(
  "VisualFailed",
  {
    failed: Schema.Array(Schema.String),
  },
) {}

const Thresholds = Schema.Struct({
  limit: Schema.Finite,
  pairs: Schema.Record(
    Schema.String,
    Schema.Struct({ limit: Schema.Finite, reason: Schema.String }),
  ),
});

const outputDir = NodePath.join(appDir, "visual-output");

const thresholdsPath = NodePath.join(import.meta.dirname, "thresholds.json");

const only = process.argv.flatMap((arg, index) =>
  process.argv[index - 1] === "--only" ? arg.split(",") : [],
);

const designTime = () => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate(), 11, 12).getTime();
};

const build = ChildProcess.make("pnpm run build", {
  cwd: appDir,
  stdout: "inherit",
  stderr: "inherit",
  shell: true,
}).pipe(
  Effect.flatMap((child) => child.exitCode),
  Effect.filterOrFail(
    (code) => code === 0,
    () => new VisualFailed({ failed: ["build"] }),
  ),
  Effect.scoped,
);

const nameOf = (design: string) => design.replace(/\.html$/, "");

const fileOf = (design: string) => nameOf(design).replace("/", "-");

type Thresholds = typeof Thresholds.Type;

const shootPair = (running: Running, designs: Page, pair: Pair, seed: AppState, now: number) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const file = fileOf(pair.design);
    const size = yield* frameSize(yield* fs.readFileString(NodePath.join(designsDir, pair.design)));
    const designPng = yield* shootDesign(designs, pair.design, size);
    const appPng = yield* shootApp(running, pair, pair.state(seed, now), size);
    const diff = compare(yield* decodePng(designPng), yield* decodePng(appPng));
    yield* fs.writeFile(NodePath.join(outputDir, `${file}-design.png`), designPng);
    yield* fs.writeFile(NodePath.join(outputDir, `${file}-app.png`), appPng);
    yield* fs.writeFile(
      NodePath.join(outputDir, `${file}-diff.png`),
      yield* encodePng(diff.overlay),
    );
    return diff.percent;
  });

const shootAll = (running: Running, seed: AppState, now: number, thresholds: Thresholds) =>
  Effect.gen(function* () {
    const designs = yield* openDesigns(running);
    const chosen = pairs.filter((pair) => only.length === 0 || only.includes(nameOf(pair.design)));
    const results: Array<Result> = [];
    for (const pair of chosen) {
      const name = nameOf(pair.design);
      const shot = yield* Effect.exit(
        shootPair(running, designs, pair, seed, now).pipe(Effect.retry(Schedule.recurs(1))),
      );
      if (Exit.isFailure(shot))
        yield* Effect.logError("The pair failed", Cause.pretty(shot.cause)).pipe(
          Effect.annotateLogs({ pair: name }),
        );
      const percent = Exit.isSuccess(shot) ? shot.value : 100;
      const known = thresholds.pairs[name];
      const result: Result = {
        name,
        file: fileOf(pair.design),
        percent,
        limit: known?.limit ?? thresholds.limit,
        reason: known?.reason,
      };
      yield* Console.log(
        `${isOver(result) ? "OVER" : "ok  "} ${percent.toFixed(2).padStart(6)}%  ${name}`,
      );
      results.push(result);
    }
    return results;
  }).pipe(Effect.scoped);

const check = (profile: string, now: number) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const thresholds = yield* Schema.decodeEffect(Schema.fromJsonString(Thresholds))(
      yield* fs.readFileString(thresholdsPath),
    );
    const seed = makeSeedState(now, randomUUID);
    const running = yield* launch(profile, "visual", { seed, fixedNow: new Date(now) });
    const results = yield* shootAll(running, seed, now, thresholds);
    yield* running.close;
    return results;
  }).pipe(Effect.scoped);

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const now = designTime();
  yield* build;
  yield* fs.remove(outputDir, { recursive: true }).pipe(Effect.ignore);
  yield* fs.makeDirectory(outputDir, { recursive: true });
  const results = yield* withProfile((profile) => check(profile, now));
  const report = NodePath.join(outputDir, "index.html");
  yield* fs.writeFileString(report, renderReport(results));
  const over = worstFirst(results).filter(isOver);
  yield* Console.log(
    `${results.length - over.length} of ${results.length} pairs within their limit.`,
  );
  yield* Console.log(`Report: ${report}`);
  if (over.length > 0)
    return yield* new VisualFailed({ failed: over.map((result) => result.name) });
  return results.length;
}).pipe(Effect.provide(NodeServices.layer));

NodeRuntime.runMain(program);
