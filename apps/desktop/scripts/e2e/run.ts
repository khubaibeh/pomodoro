import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Cause, Console, Effect, Exit, FileSystem, Schema } from "effect";
import { ChildProcess } from "effect/process";
import { Build, appDir, outputDir, packagedExe } from "./harness/app.ts";
import { blocked } from "./flows/session/blocked.ts";
import { clock } from "./flows/session/clock.ts";
import { companion } from "./flows/session/companion.ts";
import { coreLoop } from "./flows/session/core-loop.ts";
import { history } from "./flows/data/history.ts";
import { planning } from "./flows/data/planning.ts";
import { recovery } from "./flows/data/recovery.ts";
import { settings } from "./flows/setup/settings.ts";
import { setup } from "./flows/setup/setup.ts";

class E2eFailed extends Schema.TaggedError<E2eFailed>()("E2eFailed", {
  failed: Schema.Array(Schema.String),
}) {}

interface Scenario {
  readonly name: string;
  readonly run: Effect.Effect<unknown, unknown, Effect.Services<typeof coreLoop>>;
  readonly known?: string;
}

const scenarios: ReadonlyArray<Scenario> = [
  { name: "core-loop", run: coreLoop },
  { name: "recovery", run: recovery },
  { name: "planning", run: planning },
  { name: "history", run: history },
  { name: "setup", run: setup },
  { name: "settings", run: settings },
  { name: "companion", run: companion },
  { name: "blocked", run: blocked },
  { name: "clock", run: clock },
];

const packaged = process.argv.includes("--packaged");

const only = process.argv.flatMap((arg, index) =>
  process.argv[index - 1] === "--only" ? arg.split(",") : [],
);

const build = ChildProcess.make("pnpm run build", {
  cwd: appDir,
  stdout: "inherit",
  stderr: "inherit",
  shell: true,
}).pipe(
  Effect.flatMap((child) => child.exitCode),
  Effect.filterOrFail(
    (code) => code === 0,
    () => new E2eFailed({ failed: ["build"] }),
  ),
  Effect.scoped,
);

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  if (packaged) {
    if (!(yield* fs.exists(packagedExe)))
      return yield* new E2eFailed({ failed: [`missing ${packagedExe}, run pnpm package first`] });
  } else {
    yield* build;
  }
  yield* fs.remove(outputDir, { recursive: true }).pipe(Effect.ignore);
  const chosen = scenarios.filter((scenario) => only.length === 0 || only.includes(scenario.name));
  const failed: Array<string> = [];
  const known: Array<string> = [];
  for (const scenario of chosen) {
    yield* Console.log(scenario.name);
    const exit = yield* Effect.exit(scenario.run);
    if (Exit.isSuccess(exit)) {
      if (scenario.known) yield* Console.log(`  known failure now passes: ${scenario.known}`);
      continue;
    }
    yield* Console.error(`  FAILED: ${Cause.pretty(exit.cause)}`);
    if (scenario.known) known.push(`${scenario.name} (${scenario.known})`);
    else failed.push(scenario.name);
  }
  yield* Console.log(
    `${chosen.length - failed.length - known.length} of ${chosen.length} scenarios passed${packaged ? " on the packaged build" : ""}.`,
  );
  if (known.length > 0) yield* Console.log(`Known failures: ${known.join("; ")}`);
  yield* Console.log(`Screenshots: ${outputDir}`);
  if (failed.length > 0) return yield* new E2eFailed({ failed });
  return chosen.length;
}).pipe(Effect.provideService(Build, { packaged }), Effect.provide(NodeServices.layer));

NodeRuntime.runMain(program);
