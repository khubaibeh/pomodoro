import { readAppStateJson } from "@pomodoro/core/migrate";
import type { AppState } from "@pomodoro/core/model";
import { Db, type DbApi } from "@pomodoro/db/db";
import { migrate, schemaStatus } from "@pomodoro/db/migrate";
import { Effect, Exit, FileSystem, Layer, Option, Result, Scope } from "effect";
import { type Access, databaseLayer } from "./driver.ts";

export interface Opened {
  readonly db: DbApi;
  readonly state: AppState;
  readonly access: Access;
}

export interface DataPaths {
  readonly database: string;
  readonly legacy: string;
}

const sidecars = (database: string) => [database, `${database}-wal`, `${database}-shm`];

const connect = (path: string, access: Access, scope: Scope.Scope) =>
  Effect.gen(function* () {
    const child = yield* Scope.fork(scope);
    const database = yield* Layer.buildWithScope(databaseLayer(path, access), child).pipe(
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
      .pipe(Effect.catchCause((cause) => Effect.logError("Could not keep state.json.bad", cause)));
    return { state: yield* fallback, imported: false };
  });

const openReadOnly = (paths: DataPaths, fallback: Effect.Effect<AppState>, scope: Scope.Scope) =>
  Effect.gen(function* () {
    const { database } = yield* connect(paths.database, "read", scope);
    const db = yield* Db.make.pipe(Effect.provideContext(database));
    const loaded = yield* db.load.pipe(
      Effect.catchCause((cause) =>
        Effect.logError("Could not read the newer database", cause).pipe(Effect.as(Option.none())),
      ),
    );
    const opened: Opened = {
      db,
      state: Option.isSome(loaded) ? loaded.value : yield* fallback,
      access: "read",
    };
    return opened;
  });

const probe = (path: string, scope: Scope.Scope) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if (!(yield* fs.exists(path))) return "behind" as const;
    const { database, close } = yield* connect(path, "read", scope);
    return yield* schemaStatus.pipe(Effect.provideContext(database), Effect.ensuring(close));
  });

const openWritable = (paths: DataPaths, fallback: Effect.Effect<AppState>, scope: Scope.Scope) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if ((yield* probe(paths.database, scope)) === "newer") {
      yield* Effect.logWarning("The database is from a newer version, so it stays read-only");
      return yield* openReadOnly(paths, fallback, scope);
    }
    const { database, close } = yield* connect(paths.database, "write", scope);
    return yield* Effect.gen(function* () {
      yield* migrate;
      const db = yield* Db.make;
      const loaded = yield* db.load;
      if (Option.isSome(loaded)) return { db, state: loaded.value, access: "write" } as const;
      const legacy = yield* readLegacy(paths, fallback);
      yield* db.replace(legacy.state);
      if (legacy.imported) {
        yield* Effect.logInfo("Imported state.json into the database");
        yield* fs
          .rename(paths.legacy, `${paths.legacy}.imported`)
          .pipe(
            Effect.catchCause((cause) => Effect.logError("Could not rename state.json", cause)),
          );
      }
      return { db, state: legacy.state, access: "write" } as const;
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

const openMemory = (fallback: Effect.Effect<AppState>, scope: Scope.Scope) =>
  Effect.gen(function* () {
    const { database } = yield* connect(":memory:", "write", scope);
    const db = yield* Effect.andThen(migrate, Db.make).pipe(Effect.provideContext(database));
    const opened: Opened = { db, state: yield* fallback, access: "read" };
    return opened;
  });

export const openData = (paths: DataPaths, fallback: Effect.Effect<AppState>) =>
  Effect.gen(function* () {
    const scope = yield* Scope.Scope;
    return yield* openWritable(paths, fallback, scope).pipe(
      Effect.catchCause((cause) =>
        Effect.logError(
          "The database was unreadable, so it was kept as companion.db.bad",
          cause,
        ).pipe(
          Effect.andThen(moveAside(paths.database)),
          Effect.andThen(openWritable(paths, fallback, scope)),
        ),
      ),
      Effect.catchCause((cause) =>
        Effect.logError("The database could not open, so changes stay in memory", cause).pipe(
          Effect.andThen(openMemory(fallback, scope)),
        ),
      ),
    );
  }).pipe(Effect.withLogSpan("open-data"));
