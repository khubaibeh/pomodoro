import { Effect, FileSystem, Logger } from "effect";
import * as NodePath from "node:path";

export interface LogFileOptions {
  readonly maxBytes: number;
  readonly keep: number;
}

const defaults: LogFileOptions = { maxBytes: 512 * 1024, keep: 3 };

const fileAt = (dir: string, index: number) =>
  NodePath.join(dir, index === 0 ? "main.log" : `main.${index}.log`);

const rotate = (fs: FileSystem.FileSystem, dir: string, keep: number) =>
  Effect.forEach(
    Array.from({ length: keep - 1 }, (_, offset) => keep - 1 - offset),
    (index) =>
      fs
        .exists(fileAt(dir, index - 1))
        .pipe(
          Effect.flatMap((found) =>
            found ? fs.rename(fileAt(dir, index - 1), fileAt(dir, index)) : Effect.void,
          ),
        ),
    { discard: true },
  );

export const appendLog = (
  fs: FileSystem.FileSystem,
  dir: string,
  lines: ReadonlyArray<string>,
  options: LogFileOptions = defaults,
) =>
  Effect.gen(function* () {
    const path = fileAt(dir, 0);
    const text = lines.map((line) => `${line}\n`).join("");
    yield* fs.makeDirectory(dir, { recursive: true });
    const size = yield* fs.stat(path).pipe(
      Effect.map((info) => Number(info.size)),
      Effect.orElseSucceed(() => 0),
    );
    if (size > 0 && size + Buffer.byteLength(text) > options.maxBytes)
      yield* rotate(fs, dir, options.keep);
    yield* fs.writeFileString(path, text, { flag: "a" });
  }).pipe(
    Effect.catchCause((cause) =>
      Effect.sync(() => process.stderr.write(`Could not write the log file: ${String(cause)}\n`)),
    ),
  );

export const fileLogger = (dir: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    return yield* Logger.batched(Logger.formatLogFmt, {
      window: "500 millis",
      flush: (lines) => appendLog(fs, dir, lines),
    });
  });
