import { readAppStateJson } from "@pomodoro/core/migrate";
import type { AppState } from "@pomodoro/core/model";
import { Storage } from "@pomodoro/core/status";
import { type Database, DbError } from "@pomodoro/db/database";
import { Db, type DbApi } from "@pomodoro/db/db";
import { migrate, schemaStatus } from "@pomodoro/db/migrate";
import { Effect, Exit, FileSystem, Layer, Option, Result, Schedule, Scope } from "effect";
import { type Access, databaseLayer } from "./driver.ts";

export interface Opened {
  readonly db: DbApi;
  readonly state: AppState;
  readonly storage: Storage;
}

export interface DataPaths {
  readonly database: string;
  readonly legacy: string;
}

const busyCodes = new Set([5, 6]);

const corruptCodes = new Set([11, 26]);

export type LayerFor = (path: string, access: Access) => Layer.Layer<Database, DbError>;

interface Opening {
  readonly scope: Scope.Scope;
  readonly layerFor: LayerFor;
}

const sidecars = (database: string) => [database, `${database}-wal`, `${database}-shm`];

const sqliteCode = (cause: unknown): number | undefined => {
  let current = cause;
  for (let depth = 0; depth < 8 && typeof current === "object" && current !== null; depth += 1) {
    if ("errcode" in current && typeof current.errcode === "number") return current.errcode & 0xff;
    current = "cause" in current ? current.cause : undefined;
  }
  return undefined;
};

const isBusy = (error: DbError) => busyCodes.has(sqliteCode(error.cause) ?? -1);

const isCorrupt = (error: DbError) => corruptCodes.has(sqliteCode(error.cause) ?? -1);

const connect = (path: string, access: Access, opening: Opening) =>
  Effect.gen(function* () {
    const child = yield* Scope.fork(opening.scope);
    const database = yield* Layer.buildWithScope(opening.layerFor(path, access), child).pipe(
      Effect.onError((cause) => Scope.close(child, Exit.failCause(cause))),
    );
    return { database, close: Scope.close(child, Exit.void) };
  });

const readLegacy = (paths: DataPaths, fallback: Effect.Effect<AppState>) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(paths.legacy).pipe(Effect.option);
    if (Option.isNone(text)) return { state: yield* fallback, imported: false };
    const read = readAppStateJson(text.value);
    if (Result.isSuccess(read)) return { state: read.success, imported: true };
    if (read.failure.kind === "newer") {
      yield* Effect.logWarning(
        `state.json is from a newer version (${read.failure.version}), so it was left as it is`,
      );
      return { state: yield* fallback, imported: false };
    }
    yield* Effect.logWarning("state.json was unreadable, so it was kept as state.json.bad");
    yield* fs
      .rename(paths.legacy, `${paths.legacy}.bad`)
      .pipe(
        Effect.catchTag("PlatformError", (error) =>
          Effect.logError("Could not keep state.json.bad", error),
        ),
      );
    return { state: yield* fallback, imported: false };
  });

const openReadOnly = (paths: DataPaths, fallback: Effect.Effect<AppState>, opening: Opening) =>
  Effect.gen(function* () {
    const { database } = yield* connect(paths.database, "read", opening);
    const db = yield* Db.make.pipe(Effect.provideContext(database));
    const loaded = yield* db.load.pipe(
      Effect.catchTag("DbError", (error) =>
        Effect.logError("Could not read the newer database", error).pipe(
          Effect.as(Option.none<AppState>()),
        ),
      ),
    );
    const opened: Opened = {
      db,
      state: Option.isSome(loaded) ? loaded.value : yield* fallback,
      storage: Storage.cases.ReadOnlyNewer.make({}),
    };
    return opened;
  });

const probe = (path: string, opening: Opening) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if (!(yield* fs.exists(path))) return "behind" as const;
    const { database, close } = yield* connect(path, "read", opening);
    return yield* schemaStatus.pipe(Effect.provideContext(database), Effect.ensuring(close));
  });

const openWritable = (
  paths: DataPaths,
  fallback: Effect.Effect<AppState>,
  opening: Opening,
  storage: Storage,
) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if ((yield* probe(paths.database, opening)) === "newer") {
      yield* Effect.logWarning("The database is from a newer version, so it stays read-only");
      return yield* openReadOnly(paths, fallback, opening);
    }
    const { database, close } = yield* connect(paths.database, "write", opening);
    return yield* Effect.gen(function* () {
      yield* migrate;
      const db = yield* Db.make;
      const loaded = yield* db.load;
      if (Option.isSome(loaded)) {
        const opened: Opened = { db, state: loaded.value, storage };
        return opened;
      }
      const legacy = yield* readLegacy(paths, fallback);
      yield* db.replace(legacy.state);
      if (legacy.imported) {
        yield* Effect.logInfo("Imported state.json into the database");
        yield* fs
          .rename(paths.legacy, `${paths.legacy}.imported`)
          .pipe(
            Effect.catchTag("PlatformError", (error) =>
              Effect.logError("Could not rename state.json", error),
            ),
          );
      }
      const opened: Opened = { db, state: legacy.state, storage };
      return opened;
    }).pipe(
      Effect.provideContext(database),
      Effect.onError(() => close),
    );
  });

const moveAside = (database: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    for (const path of sidecars(database)) {
      if (yield* fs.exists(path)) yield* fs.rename(path, `${path}.bad`);
    }
  });

const openMemory = (fallback: Effect.Effect<AppState>, opening: Opening, cause: string) =>
  Effect.gen(function* () {
    const { database } = yield* connect(":memory:", "write", opening);
    const db = yield* Effect.andThen(migrate, Db.make).pipe(Effect.provideContext(database));
    const opened: Opened = {
      db,
      state: yield* fallback,
      storage: Storage.cases.Memory.make({ cause }),
    };
    return opened;
  });

const busyRetry = Schedule.exponential("200 millis").pipe(Schedule.upTo({ times: 5 }));

const readOperations = new Set(["load", "timer.get", "settings.get", "companion.get"]);

const memoryCause = (error: DbError) => {
  if (isBusy(error)) return "Another program is holding the database";
  if (error.operation === "schema.migrate") return "The saved data could not be upgraded";
  if (readOperations.has(error.operation) || error.operation.endsWith(".list"))
    return "Some saved data could not be read";
  return "The database could not open";
};

export const openData = (
  paths: DataPaths,
  fallback: Effect.Effect<AppState>,
  layerFor: LayerFor = databaseLayer,
) =>
  Effect.gen(function* () {
    const opening: Opening = { scope: yield* Scope.Scope, layerFor };
    const fallBackToMemory = (cause: string, error: unknown) =>
      Effect.logError(
        `${cause}, so changes stay in memory and the file is left as it is`,
        error,
      ).pipe(Effect.andThen(openMemory(fallback, opening, cause)));
    const recover = Effect.gen(function* () {
      yield* moveAside(paths.database);
      const badPath = `${paths.database}.bad`;
      yield* Effect.logError(`The database was damaged, so it was kept as ${badPath}`);
      return yield* openWritable(
        paths,
        fallback,
        opening,
        Storage.cases.Recovered.make({ badPath }),
      );
    });
    return yield* openWritable(paths, fallback, opening, Storage.cases.Writable.make({})).pipe(
      Effect.retry({
        schedule: busyRetry,
        while: (error) => error instanceof DbError && isBusy(error),
      }),
      Effect.catchTag("DbError", (error) =>
        isCorrupt(error)
          ? recover.pipe(
              Effect.catchTag("DbError", (again) => fallBackToMemory(memoryCause(again), again)),
            )
          : fallBackToMemory(memoryCause(error), error),
      ),
      Effect.catchTag("StateRejected", (error) =>
        fallBackToMemory("The first saved state could not be stored", error),
      ),
      Effect.catchTag("PlatformError", (error) =>
        fallBackToMemory("The database file could not be reached", error),
      ),
    );
  }).pipe(Effect.withLogSpan("open-data"));
