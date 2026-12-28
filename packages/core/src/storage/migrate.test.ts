import { Result, Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { earnedPoints, roomStage } from "../companion/companion.ts";
import { encodeAppStateJson, initialState, stateVersion } from "../model/model.ts";
import { makeSeedState } from "../model/seed.ts";
import { migrateAppState, migrations, readAppStateJson } from "./migrate.ts";

const t0 = new Date(2026, 11, 28, 11, 12).getTime();

let count = 0;

const seed = makeSeedState(t0, () => `id-${++count}`);

const toRecord = Schema.decodeUnknownSync(Schema.Record(Schema.String, Schema.Unknown));

const omit = (record: Record<string, unknown>, keys: ReadonlyArray<string>) =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)));

const encoded = (): Record<string, unknown> => {
  const raw: unknown = JSON.parse(encodeAppStateJson(seed));
  return toRecord(raw);
};

const versionOne = (): Record<string, unknown> => {
  const current = encoded();
  return {
    ...omit(current, ["version", "celebratedStage"]),
    settings: omit(toRecord(current["settings"]), ["soundFocusOnly"]),
  };
};

describe("state migrations", () => {
  it("has one step for every older version", () => {
    expect(migrations).toHaveLength(stateVersion - 1);
  });

  it("reads the current version as is", () => {
    const read = readAppStateJson(encodeAppStateJson(seed));
    expect(Result.isSuccess(read) && read.success).toEqual(seed);
  });

  it("upgrades a version 1 file and keeps its data", () => {
    const read = migrateAppState(versionOne());
    expect(Result.isSuccess(read)).toBe(true);
    if (Result.isFailure(read)) return;
    expect(read.success.version).toBe(stateVersion);
    expect(read.success.settings.soundFocusOnly).toBe(true);
    expect(read.success.celebratedStage).toBe(roomStage(earnedPoints(seed)));
    expect(read.success.log).toEqual(seed.log);
    expect(read.success.tasks).toEqual(seed.tasks);
  });

  it("keeps a choice the old file already made", () => {
    const old = versionOne();
    const read = migrateAppState({
      ...old,
      settings: { ...toRecord(old["settings"]), soundFocusOnly: false },
    });
    expect(Result.isSuccess(read) && read.success.settings.soundFocusOnly).toBe(false);
  });

  it("refuses a newer version without guessing", () => {
    const read = migrateAppState({ ...encoded(), version: stateVersion + 1 });
    expect(Result.isFailure(read) && read.failure).toEqual({
      kind: "newer",
      version: stateVersion + 1,
    });
  });

  it("calls broken input unreadable", () => {
    for (const text of ["{not json", "[]", '"text"', JSON.stringify({ version: "two" })]) {
      const read = readAppStateJson(text);
      expect(Result.isFailure(read) && read.failure).toEqual({ kind: "unreadable" });
    }
    const broken = migrateAppState({ ...encoded(), round: -1 });
    expect(Result.isFailure(broken) && broken.failure).toEqual({ kind: "unreadable" });
    expect(Result.isSuccess(migrateAppState(initialState))).toBe(true);
  });
});
