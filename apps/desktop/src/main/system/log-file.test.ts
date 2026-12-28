import { NodeServices } from "@effect/platform-node";
import { Console, Effect, FileSystem } from "effect";
import * as NodeFs from "node:fs";
import * as NodeOs from "node:os";
import * as NodePath from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { type LogFileOptions, appendLog } from "./log-file.ts";

let dir = "";

let reported: Array<ReadonlyArray<unknown>> = [];

const recording: Console.Console = Object.assign(Object.create(Console.Console.defaultValue()), {
  error: (...args: ReadonlyArray<unknown>) => {
    reported.push(args);
  },
});

beforeEach(() => {
  dir = NodeFs.mkdtempSync(NodePath.join(NodeOs.tmpdir(), "companion-log-"));
  reported = [];
});

afterEach(() => {
  NodeFs.rmSync(dir, { recursive: true, force: true });
});

const read = (name: string) => NodeFs.readFileSync(NodePath.join(dir, name), "utf8");

const append = (
  target: string,
  batches: ReadonlyArray<ReadonlyArray<string>>,
  options?: LogFileOptions,
) =>
  Effect.runPromise(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      for (const lines of batches) yield* appendLog(fs, target, lines, options);
    }).pipe(Effect.provide(NodeServices.layer), Effect.provideService(Console.Console, recording)),
  );

describe("log file", () => {
  it("appends lines and creates the folder", async () => {
    const logs = NodePath.join(dir, "logs");
    await append(logs, [["one", "two"], ["three"]]);
    expect(NodeFs.readFileSync(NodePath.join(logs, "main.log"), "utf8")).toBe("one\ntwo\nthree\n");
  });

  it("rotates past the size limit and keeps a fixed number of files", async () => {
    await append(dir, [["aaaaa"], ["bbbbb"], ["ccccc"], ["ddddd"]], { maxBytes: 8, keep: 3 });
    expect(NodeFs.readdirSync(dir).toSorted()).toEqual(["main.1.log", "main.2.log", "main.log"]);
    expect(read("main.log")).toBe("ddddd\n");
    expect(read("main.1.log")).toBe("ccccc\n");
    expect(read("main.2.log")).toBe("bbbbb\n");
  });

  it("never fails when the folder cannot be written", async () => {
    const blocked = NodePath.join(dir, "file");
    NodeFs.writeFileSync(blocked, "");
    await expect(append(NodePath.join(blocked, "logs"), [["lost"]])).resolves.toBeUndefined();
    expect(reported).toHaveLength(1);
  });
});
