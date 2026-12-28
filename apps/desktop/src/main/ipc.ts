import { parseEnvelope } from "@pomodoro/core/intent";
import { parseAppState } from "@pomodoro/core/model";
import { Effect, FileSystem, Option, Schema, Stream } from "effect";
import { app, BrowserWindow, dialog, ipcMain, Notification } from "electron";
import * as NodePath from "node:path";
import { type Snapshot, channels } from "../preload/api.ts";
import { Data } from "./db/data.ts";
import { subscribe } from "./system/events.ts";
import { openAtLogin, setOpenAtLogin } from "./system/login.ts";
import { Shell } from "./windows/shell.ts";

class CsvError extends Schema.TaggedError<CsvError>()("CsvError", {
  cause: Schema.Defect(),
}) {}

const ShellNotice = Schema.Struct({
  title: Schema.String,
  body: Schema.String,
  silent: Schema.Boolean,
});

const LogEntry = Schema.Struct({
  level: Schema.Literals(["Debug", "Info", "Warn", "Error", "Fatal"]),
  message: Schema.String,
  annotations: Schema.Record(Schema.String, Schema.String),
});

const parseNotice = Schema.decodeUnknownOption(ShellNotice);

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

export const registerIpc = (csvTarget: Option.Option<string>) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const data = yield* Data;
    const shell = yield* Shell;
    const run = Effect.runForkWith(yield* Effect.context());

    const publish = (effect: Effect.Effect<Snapshot>) =>
      effect.pipe(Effect.flatMap((snapshot) => shell.broadcast(snapshot)));

    const saveCsv = (text: string) =>
      Effect.gen(function* () {
        const path = Option.isSome(csvTarget) ? csvTarget : yield* pickCsvPath(shell.main);
        if (Option.isNone(path)) return false;
        yield* fs
          .writeFileString(path.value, `\uFEFF${text}`)
          .pipe(Effect.mapError((cause) => new CsvError({ cause })));
        return true;
      }).pipe(
        Effect.catchCause((cause) =>
          Effect.logError("Could not save the CSV file", cause).pipe(Effect.as(false)),
        ),
      );

    yield* answer(channels.load, () => Effect.map(data.snapshot, (snapshot) => snapshot.state));
    yield* answer(channels.snapshot, () => data.snapshot);
    yield* answer(channels.saveCsv, (raw) =>
      Option.match(parseText(raw), { onNone: () => Effect.succeed(false), onSome: saveCsv }),
    );
    yield* answer(channels.getOpenAtLogin, () => openAtLogin);
    yield* answer(channels.setOpenAtLogin, (raw) =>
      Option.match(parseFlag(raw), { onNone: () => openAtLogin, onSome: setOpenAtLogin }),
    );

    yield* on(channels.send, (event, raw) =>
      Option.match(parseEnvelope(raw), {
        onNone: () =>
          Effect.logWarning("Ignored an invalid change from a window").pipe(
            Effect.andThen(
              Effect.flatMap(data.snapshot, (snapshot) => resend(event.sender, snapshot)),
            ),
          ),
        onSome: (envelope) =>
          Effect.gen(function* () {
            const applied = yield* data.apply(envelope, shell.roleOf(event.sender));
            if (applied.changed) yield* shell.broadcast(applied.snapshot, event.sender);
            if (applied.senderBehind) yield* resend(event.sender, applied.snapshot);
          }),
      }),
    );
    yield* on(channels.save, (event, raw) =>
      Option.match(parseAppState(raw), {
        onNone: () =>
          Effect.logWarning("Ignored an invalid state from a window").pipe(
            Effect.andThen(
              Effect.flatMap(data.snapshot, (snapshot) => resend(event.sender, snapshot)),
            ),
          ),
        onSome: (state) => publish(data.replace(state)),
      }),
    );
    yield* on(channels.clear, () =>
      publish(data.clear).pipe(Effect.andThen(Effect.logInfo("Cleared all data"))),
    );
    yield* on(channels.notify, (_event, raw) =>
      Effect.sync(() =>
        Option.map(parseNotice(raw), (notice) => {
          if (!Notification.isSupported()) return;
          const shown = new Notification(notice);
          shown.on("click", () => run(shell.reveal));
          shown.show();
        }),
      ),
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
  });
