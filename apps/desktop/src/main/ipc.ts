import { decodeEnvelope } from "@pomodoro/core/intent";
import { readAppStateJson } from "@pomodoro/core/migrate";
import { Effect, FileSystem, Option, Result, Schema, Stream } from "effect";
import { app, BrowserWindow, dialog, ipcMain } from "electron";
import * as NodePath from "node:path";
import { type Snapshot, channels, testChannels } from "../preload/api.ts";
import { Data } from "./db/data.ts";
import { Protection } from "./protection/protection.ts";
import { subscribe } from "./system/events.ts";
import { openAtLogin, setOpenAtLogin } from "./system/login.ts";
import { Shell } from "./windows/shell.ts";

class CsvError extends Schema.TaggedError<CsvError, { readonly brand: unique symbol }>()(
  "CsvError",
  {
    cause: Schema.Defect(),
  },
) {}

const LogEntry = Schema.Struct({
  level: Schema.Literals(["Debug", "Info", "Warn", "Error", "Fatal"]),
  message: Schema.String,
  annotations: Schema.Record(Schema.String, Schema.String),
});

const parseLog = Schema.decodeUnknownOption(LogEntry);

const parseFlag = Schema.decodeUnknownOption(Schema.Boolean);

const parseText = Schema.decodeUnknownOption(Schema.String);

type Received = readonly [Electron.IpcMainEvent, unknown];

const on = <R>(
  channel: string,
  handle: (event: Electron.IpcMainEvent, raw: unknown) => Effect.Effect<void, never, R>,
) =>
  subscribe<Received>((emit) => {
    const listener = (event: Electron.IpcMainEvent, raw: unknown) => emit([event, raw]);
    ipcMain.on(channel, listener);
    return () => ipcMain.removeListener(channel, listener);
  }).pipe(
    Effect.flatMap((received) =>
      received.pipe(
        Stream.runForEach(([event, raw]) => handle(event, raw)),
        Effect.forkScoped,
      ),
    ),
  );

const answer = <A, R>(channel: string, handle: (raw: unknown) => Effect.Effect<A, never, R>) =>
  Effect.gen(function* () {
    const runPromise = Effect.runPromiseWith(yield* Effect.context<R>());
    yield* Effect.acquireRelease(
      Effect.sync(() => ipcMain.handle(channel, (_event, raw: unknown) => runPromise(handle(raw)))),
      () => Effect.sync(() => ipcMain.removeHandler(channel)),
    );
  });

const resend = (sender: Electron.WebContents, snapshot: Snapshot) =>
  Effect.sync(() => {
    if (!sender.isDestroyed()) sender.send(channels.changed, snapshot);
  });

const pickCsvPath = (window: BrowserWindow) =>
  Effect.tryPromise({
    try: () =>
      dialog.showSaveDialog(window, {
        defaultPath: NodePath.join(app.getPath("documents"), "focus-log.csv"),
        filters: [{ name: "CSV", extensions: ["csv"] }],
      }),
    catch: (cause) => new CsvError({ cause }),
  }).pipe(
    Effect.map((picked) =>
      picked.canceled || !picked.filePath ? Option.none() : Option.some(picked.filePath),
    ),
  );

export interface IpcOptions {
  readonly csvTarget: Option.Option<string>;
  readonly testHooks: boolean;
}

export const registerIpc = ({ csvTarget, testHooks }: IpcOptions) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const data = yield* Data;
    const shell = yield* Shell;
    const protection = yield* Protection;

    const saveCsv = (text: string) =>
      Effect.gen(function* () {
        const path = Option.isSome(csvTarget) ? csvTarget : yield* pickCsvPath(shell.main);
        if (Option.isNone(path)) return false;
        yield* fs
          .writeFileString(path.value, `\uFEFF${text}`)
          .pipe(Effect.mapError((cause) => new CsvError({ cause })));
        return true;
      }).pipe(
        Effect.catchTag("CsvError", (error) =>
          Effect.logError("Could not save the CSV file", error).pipe(Effect.as(false)),
        ),
      );

    yield* data.published.pipe(
      Stream.runForEach(({ snapshot, origin }) => shell.broadcast(snapshot, origin)),
      Effect.forkScoped,
    );

    yield* answer(channels.snapshot, () => data.snapshot);
    yield* answer(channels.getProtection, () => protection.watcher);
    yield* answer(channels.saveCsv, (raw) =>
      Option.match(parseText(raw), { onNone: () => Effect.succeed(false), onSome: saveCsv }),
    );
    yield* answer(channels.getOpenAtLogin, () => openAtLogin);
    yield* answer(channels.setOpenAtLogin, (raw) =>
      Option.match(parseFlag(raw), { onNone: () => openAtLogin, onSome: setOpenAtLogin }),
    );

    yield* on(channels.send, (event, raw) =>
      decodeEnvelope(raw).pipe(
        Effect.flatMap((envelope) => data.apply(envelope, event.sender.id)),
        Effect.flatMap((applied) =>
          applied.senderBehind ? resend(event.sender, applied.snapshot) : Effect.void,
        ),
        Effect.catchTag("EnvelopeRefused", (error) =>
          Effect.logWarning("Ignored an invalid change from a window", error).pipe(
            Effect.andThen(
              Effect.flatMap(data.snapshot, (snapshot) => resend(event.sender, snapshot)),
            ),
          ),
        ),
      ),
    );
    yield* on(channels.clear, () =>
      data.clear.pipe(Effect.andThen(Effect.logInfo("Cleared all data"))),
    );
    yield* on(channels.openMini, () => shell.openMini);
    yield* on(channels.closeMini, () => shell.closeMini);
    yield* on(channels.showReview, () =>
      Effect.all([shell.closeMini, shell.reveal, shell.command({ kind: "review" })], {
        discard: true,
      }),
    );
    yield* on(channels.alwaysOnTop, (event, raw) =>
      Effect.sync(() =>
        Option.map(parseFlag(raw), (onTop) =>
          BrowserWindow.fromWebContents(event.sender)?.setAlwaysOnTop(onTop),
        ),
      ),
    );
    yield* on(channels.log, (event, raw) =>
      Option.match(parseLog(raw), {
        onNone: () => Effect.void,
        onSome: (entry) =>
          Effect.logWithLevel(entry.level)(entry.message).pipe(
            Effect.annotateLogs({ ...entry.annotations, window: shell.roleOf(event.sender) }),
          ),
      }),
    );

    if (testHooks)
      yield* on(testChannels.replace, (_event, raw) =>
        Option.match(parseText(raw), {
          onNone: () => Effect.logWarning("Ignored a test state that was not text"),
          onSome: (text) => {
            const read = readAppStateJson(text);
            return Result.isSuccess(read)
              ? data.replace(read.success).pipe(Effect.asVoid)
              : Effect.logWarning("Ignored an unreadable test state");
          },
        }),
      );
  });
