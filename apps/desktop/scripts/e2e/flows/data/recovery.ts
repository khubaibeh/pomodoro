import { encodeAppStateJson } from "@pomodoro/core/model";
import { makeSeedState } from "@pomodoro/core/seed";
import { Effect, FileSystem, Option, Schema } from "effect";
import { randomUUID } from "node:crypto";
import * as NodePath from "node:path";
import { launch, withProfile } from "../../harness/app.ts";
import { ensure, step } from "../../harness/check.ts";
import { dataWhen, databaseFile, markNewer, readData, writeData } from "../../harness/data.ts";
import { readFile, replaceState, store, storeWhen } from "../../harness/page.ts";

const parseObject = Schema.decodeUnknownSync(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)),
);

const seeded = makeSeedState(Date.now(), randomUUID);

const versionOne = () => {
  const {
    version: _version,
    celebratedStage: _stage,
    ...rest
  } = parseObject(encodeAppStateJson(seeded));
  const { soundFocusOnly: _sound, ...settings } = parseObject(JSON.stringify(rest["settings"]));
  return JSON.stringify({ ...rest, settings });
};

const garbage = "this file is not a database ".repeat(40);

const sameBytes = (left: Uint8Array, right: Uint8Array) =>
  left.length === right.length && left.every((byte, index) => byte === right[index]);

const corruptDatabase = (profile: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = databaseFile(profile);
    yield* fs.writeFileString(path, garbage);
    const running = yield* launch(profile, "corrupt-database");
    const state = yield* store(running.main);
    yield* ensure(state.tasks.length === 0 && state.log.length === 0, "Defaults load");
    yield* running.shot("loaded");
    yield* running.close;
    const kept = yield* readFile(`${path}.bad`);
    yield* ensure(
      Option.exists(kept, (text) => text === garbage),
      "The broken database is kept as companion.db.bad",
    );
    yield* dataWhen(profile, "a fresh database is written", (fresh) => fresh.tasks.length === 0);
  }).pipe(Effect.scoped);

const legacyImport = (profile: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = NodePath.join(profile, "state.json");
    const text = versionOne();
    yield* fs.writeFileString(path, text);
    const running = yield* launch(profile, "state-import");
    const state = yield* store(running.main);
    yield* ensure(state.tasks.length === seeded.tasks.length, "Tasks survive the import");
    yield* ensure(state.log.length === seeded.log.length, "The log survives the import");
    yield* ensure(state.settings.soundFocusOnly, "New settings get their defaults");
    yield* running.shot("loaded");
    yield* running.close;
    yield* ensure(!(yield* fs.exists(path)), "state.json is gone from its old name");
    const kept = yield* readFile(`${path}.imported`);
    yield* ensure(
      Option.exists(kept, (old) => old === text),
      "The old file is kept as state.json.imported",
    );
    const stored = yield* readData(profile);
    yield* ensure(
      Option.exists(stored, (saved) => saved.log.length === seeded.log.length),
      "The database holds the imported log",
    );
  }).pipe(Effect.scoped);

const corruptLegacy = (profile: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = NodePath.join(profile, "state.json");
    yield* fs.writeFileString(path, "{not json");
    const running = yield* launch(profile, "corrupt-state");
    const state = yield* store(running.main);
    yield* ensure(state.tasks.length === 0, "Defaults load");
    yield* running.close;
    const kept = yield* readFile(`${path}.bad`);
    yield* ensure(
      Option.exists(kept, (text) => text === "{not json"),
      "The broken file is kept as state.json.bad",
    );
  }).pipe(Effect.scoped);

const newerDatabase = (profile: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = databaseFile(profile);
    yield* writeData(profile, seeded);
    yield* markNewer(profile);
    const before = yield* fs.readFile(path);
    const running = yield* launch(profile, "newer-database");
    const state = yield* store(running.main);
    yield* ensure(state.tasks.length === seeded.tasks.length, "The newer data loads read-only");
    yield* replaceState(running, { ...state, round: 3 });
    yield* storeWhen(running.main, "the change reaches the window", (shown) => shown.round === 3);
    yield* running.shot("loaded");
    yield* running.close;
    const after = yield* fs.readFile(path);
    yield* ensure(sameBytes(before, after), "The newer database is untouched");
    const names = yield* fs.readDirectory(profile);
    yield* ensure(!names.includes("companion.db.bad"), "The newer database is not moved aside");
  }).pipe(Effect.scoped);

export const recovery = Effect.gen(function* () {
  yield* step("a corrupt database goes aside", withProfile(corruptDatabase));
  yield* step("state.json imports once", withProfile(legacyImport));
  yield* step("a corrupt state.json goes aside", withProfile(corruptLegacy));
  yield* step("a newer database stays untouched", withProfile(newerDatabase));
});
