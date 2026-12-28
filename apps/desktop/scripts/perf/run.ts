import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { type AppState, PresetId, initialState } from "@pomodoro/core/model";
import * as Engine from "@pomodoro/core/timer";
import { Clock, Console, Effect, FileSystem, Option, Ref, Stream } from "effect";
import * as NodePath from "node:path";
import { launch, miniTarget, outputDir, withProfile } from "../e2e/harness/app.ts";
import { press } from "../e2e/harness/ax.ts";
import { type Page, connectPage } from "../e2e/harness/cdp.ts";
import { waitFor } from "../e2e/harness/check.ts";
import { store, storeWhen } from "../e2e/harness/page.ts";
import {
  cpu,
  cpuShare,
  instrument,
  metricDelta,
  metrics,
  wakeups,
  watcherStats,
} from "./probes.ts";

const windowSeconds = 15;

const work = ["TaskDuration", "ScriptDuration", "LayoutCount", "RecalcStyleCount"];

const report: Record<string, unknown> = {};

const countWrites = (profile: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const writes = yield* Ref.make({ count: 0, last: 0 });
    yield* fs.watch(profile).pipe(
      Stream.filter((event) => NodePath.basename(event.path) === "companion.db-wal"),
      Stream.runForEach(() =>
        Effect.flatMap(Clock.currentTimeMillis, (now) =>
          Ref.update(writes, (seen) =>
            now - seen.last < 50 ? seen : { count: seen.count + 1, last: now },
          ),
        ),
      ),
      Effect.forkScoped,
    );
    yield* Effect.yieldNow;
    return Effect.map(Ref.get(writes), (seen) => seen.count);
  });

const measure = (
  label: string,
  browser: Page,
  pages: ReadonlyArray<{ readonly name: string; readonly page: Page }>,
) =>
  Effect.gen(function* () {
    const cpuBefore = yield* cpu(browser);
    const before = yield* Effect.forEach(pages, ({ page }) =>
      Effect.all([metrics(page), wakeups(page)]),
    );
    const started = yield* Clock.currentTimeMillis;
    yield* Effect.sleep(`${windowSeconds} seconds`);
    const wall = ((yield* Clock.currentTimeMillis) - started) / 1000;
    const cpuAfter = yield* cpu(browser);
    const after = yield* Effect.forEach(pages, ({ page }) =>
      Effect.all([metrics(page), wakeups(page)]),
    );
    const result = {
      seconds: Number(wall.toFixed(1)),
      cpu: cpuShare(cpuBefore, cpuAfter, wall),
      pages: Object.fromEntries(
        pages.map(({ name }, index) => {
          const [metricsBefore = {}, wakeBefore] = before[index] ?? [];
          const [metricsAfter = {}, wakeAfter] = after[index] ?? [];
          return [
            name,
            {
              ...metricDelta(metricsBefore, metricsAfter, work),
              timeouts: (wakeAfter?.timeout ?? 0) - (wakeBefore?.timeout ?? 0),
              intervals: (wakeAfter?.interval ?? 0) - (wakeBefore?.interval ?? 0),
              frames: (wakeAfter?.raf ?? 0) - (wakeBefore?.raf ?? 0),
              runningAnimations: wakeAfter?.animations ?? [],
            },
          ];
        }),
      ),
    };
    report[label] = result;
    yield* Console.log(label, JSON.stringify(result, null, 2));
    return result;
  });

const browserPid = (browser: Page) =>
  Effect.map(cpu(browser), (snapshot) => snapshot.get("browser")?.pid ?? 0);

const steady = (profile: string) =>
  Effect.gen(function* () {
    const running = yield* launch(profile, "perf", { seed: initialState });
    const browser = yield* running.browser;
    yield* instrument(running.main);
    yield* Effect.sleep("3 seconds");
    yield* measure("idle", browser, [{ name: "main", page: running.main }]);

    const writes = yield* countWrites(profile);
    yield* press(running.main, "button", "Start focus");
    yield* storeWhen(running.main, "focus runs", Engine.isRunning);
    const pid = yield* browserPid(browser);
    yield* Effect.sleep("2 seconds");
    const watcherBefore = yield* watcherStats(pid);
    yield* measure("focus", browser, [{ name: "main", page: running.main }]);
    const watcherAfter = yield* watcherStats(pid);
    report["watcher"] = {
      processes: watcherAfter.length,
      cpuSeconds: Number(
        (
          watcherAfter.reduce((sum, item) => sum + item.cpu, 0) -
          watcherBefore.reduce((sum, item) => sum + item.cpu, 0)
        ).toFixed(3),
      ),
      overSeconds: windowSeconds,
      memoryMb: Number(
        (watcherAfter.reduce((sum, item) => sum + item.memory, 0) / 1024 / 1024).toFixed(1),
      ),
    };
    yield* Console.log("watcher", JSON.stringify(report["watcher"]));

    yield* running.main.evaluate("window.companion.openMini()");
    const url = yield* waitFor(
      "the mini view opens",
      Effect.map(running.targets, (all) =>
        Option.flatMap(miniTarget(all), (target) =>
          Option.fromNullishOr(target.webSocketDebuggerUrl),
        ),
      ),
    );
    const mini = yield* connectPage(url);
    yield* instrument(mini);
    yield* Effect.sleep("2 seconds");
    yield* measure("focus with mini", browser, [
      { name: "main (hidden)", page: running.main },
      { name: "mini", page: mini },
    ]);
    yield* running.main.evaluate("window.companion.closeMini()");
    report["stateWritesDuringFocus"] = {
      writes: yield* writes,
      overSeconds: windowSeconds * 2 + 6,
    };
    yield* Console.log("state writes", JSON.stringify(report["stateWritesDuringFocus"]));
    yield* running.close;
  }).pipe(Effect.scoped);

const sprint = PresetId.make("sprint");

const longSeed: AppState = {
  ...initialState,
  presets: [
    ...initialState.presets,
    { id: sprint, name: "Sprint", work: 1, rest: 1, long: 1, every: 2, auto: true },
  ],
  presetId: sprint,
  settings: { ...initialState.settings, fast: true },
};

const heap = (page: Page) =>
  Effect.gen(function* () {
    yield* page.send("HeapProfiler.collectGarbage");
    const found = yield* metrics(page);
    return {
      heapMb: Number(((found["JSHeapUsedSize"] ?? 0) / 1024 / 1024).toFixed(2)),
      nodes: found["Nodes"] ?? 0,
      listeners: found["JSEventListeners"] ?? 0,
    };
  });

const long = (profile: string) =>
  Effect.gen(function* () {
    const running = yield* launch(profile, "perf-long", { seed: longSeed });
    yield* instrument(running.main);
    const writes = yield* countWrites(profile);
    const samples: Array<{ sessions: number }> = [];
    samples.push({ sessions: 0, ...(yield* heap(running.main)) });
    yield* press(running.main, "button", "Start focus");
    for (const target of [10, 20, 30, 40, 50]) {
      yield* waitFor(
        `${target} sessions`,
        Effect.map(store(running.main), (state) =>
          state.log.length >= target ? Option.some(state.log.length) : Option.none(),
        ),
        "90 seconds",
      );
      samples.push({ sessions: target, ...(yield* heap(running.main)) });
      yield* Console.log("long run", JSON.stringify(samples.at(-1)));
    }
    report["longRun"] = { samples, stateWrites: yield* writes };
    yield* running.close;
  }).pipe(Effect.scoped);

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  yield* withProfile(steady);
  yield* withProfile(long);
  yield* fs.makeDirectory(outputDir, { recursive: true });
  yield* fs.writeFileString(NodePath.join(outputDir, "perf.json"), JSON.stringify(report, null, 2));
  yield* Console.log(`Saved ${NodePath.join(outputDir, "perf.json")}`);
}).pipe(Effect.provide(NodeServices.layer));

NodeRuntime.runMain(program);
