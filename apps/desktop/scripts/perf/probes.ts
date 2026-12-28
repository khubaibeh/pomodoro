import { Effect, Option, Schema } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import type { Page } from "../e2e/harness/cdp.ts";
import { waitFor } from "../e2e/harness/check.ts";

const ProcessInfo = Schema.Struct({
  processInfo: Schema.Array(
    Schema.Struct({ type: Schema.String, id: Schema.Number, cpuTime: Schema.Number }),
  ),
});

const parseProcessInfo = Schema.decodeUnknownOption(ProcessInfo);

const Metrics = Schema.Struct({
  metrics: Schema.Array(Schema.Struct({ name: Schema.String, value: Schema.Number })),
});

const parseMetrics = Schema.decodeUnknownOption(Metrics);

const Wakeups = Schema.Struct({
  timeout: Schema.Number,
  interval: Schema.Number,
  raf: Schema.Number,
  animations: Schema.Array(Schema.String),
});

const parseWakeups = Schema.decodeUnknownOption(Wakeups);

export type CpuSnapshot = ReadonlyMap<string, { readonly pid: number; readonly seconds: number }>;

export const cpu = (browser: Page) =>
  Effect.map(browser.send("SystemInfo.getProcessInfo"), (raw): CpuSnapshot => {
    const totals = new Map<string, { pid: number; seconds: number }>();
    for (const item of Option.match(parseProcessInfo(raw), {
      onNone: () => [],
      onSome: (info) => info.processInfo,
    })) {
      const key = item.type === "renderer" ? `renderer:${item.id}` : item.type;
      const before = totals.get(key);
      totals.set(key, { pid: item.id, seconds: (before?.seconds ?? 0) + item.cpuTime });
    }
    return totals;
  });

export const cpuShare = (before: CpuSnapshot, after: CpuSnapshot, wallSeconds: number) =>
  Object.fromEntries(
    [...after].map(([key, value]) => [
      key,
      `${(((value.seconds - (before.get(key)?.seconds ?? 0)) / wallSeconds) * 100).toFixed(2)}%`,
    ]),
  );

export const metrics = (page: Page) =>
  Effect.map(page.send("Performance.getMetrics"), (raw) =>
    Object.fromEntries(
      Option.match(parseMetrics(raw), {
        onNone: () => [],
        onSome: (found) => found.metrics.map((metric) => [metric.name, metric.value] as const),
      }),
    ),
  );

export const metricDelta = (
  before: Readonly<Record<string, number>>,
  after: Readonly<Record<string, number>>,
  names: ReadonlyArray<string>,
) =>
  Object.fromEntries(
    names.map((name) => [name, Number(((after[name] ?? 0) - (before[name] ?? 0)).toFixed(3))]),
  );

export const countWakeups = `(() => {
  const counts = { timeout: 0, interval: 0, raf: 0 };
  const wrap = (name, key) => {
    const original = window[name];
    window[name] = function (callback, ...rest) {
      if (typeof callback !== "function") return original.call(this, callback, ...rest);
      return original.call(this, function (...args) { counts[key] += 1; return callback.apply(this, args); }, ...rest);
    };
  };
  wrap("setTimeout", "timeout");
  wrap("setInterval", "interval");
  wrap("requestAnimationFrame", "raf");
  Object.defineProperty(window, "__wakeups", { value: counts });
})();`;

export const wakeups = (page: Page) =>
  page
    .evaluate(
      `({ ...window.__wakeups, animations: document.getAnimations().filter((item) => item.playState === "running").map((item) => \`\${item.animationName ?? item.constructor.name} on \${item.effect?.target?.tagName?.toLowerCase() ?? "?"}.\${String(item.effect?.target?.className?.baseVal ?? item.effect?.target?.className ?? "").split(" ").slice(0, 2).join(".")}\`) })`,
    )
    .pipe(
      Effect.map((raw) =>
        Option.getOrElse(parseWakeups(raw), () => ({
          timeout: 0,
          interval: 0,
          raf: 0,
          animations: [],
        })),
      ),
    );

export const instrument = (page: Page) =>
  Effect.gen(function* () {
    yield* page.send("Page.enable");
    yield* page.send("Performance.enable");
    yield* page.send("Page.addScriptToEvaluateOnNewDocument", { source: countWakeups });
    yield* page.send("Page.reload");
    yield* waitFor(
      "the app reloads with counters",
      page
        .evaluate(
          `Boolean(window.__wakeups) && document.readyState === "complete" && (document.body?.childElementCount ?? 0) > 0`,
        )
        .pipe(Effect.map((ready) => (ready === true ? Option.some(true) : Option.none()))),
    );
  });

const PsStats = Schema.Struct({ cpu: Schema.Number, memory: Schema.Number });

const parsePsStats = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Union([PsStats, Schema.Array(PsStats)])),
);

const powershell = (script: string) =>
  Effect.gen(function* () {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    return yield* spawner.string(
      ChildProcess.make("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script]),
    );
  });

export const watcherStats = (parentPid: number) =>
  powershell(
    `Get-CimInstance Win32_Process -Filter "ParentProcessId=${parentPid} AND Name='powershell.exe'" | ForEach-Object { $p = Get-Process -Id $_.ProcessId; [pscustomobject]@{ cpu = [double]$p.CPU; memory = [double]$p.WorkingSet64 } } | ConvertTo-Json -Compress`,
  ).pipe(
    Effect.map((text) =>
      Option.map(parsePsStats(text.trim()), (found) => (Array.isArray(found) ? found : [found])),
    ),
    Effect.map((found) => Option.getOrElse(found, () => [])),
  );
