import type { AppState } from "@pomodoro/core/model";
import { Db } from "@pomodoro/db/db";
import { latestSchema, migrate } from "@pomodoro/db/migrate";
import { Effect, Option, References } from "effect";
import * as NodePath from "node:path";
import { DatabaseSync } from "node:sqlite";
import { databaseLayer } from "../../../src/main/db/driver.ts";
import { waitFor } from "./check.ts";

export const databaseFile = (profile: string) => NodePath.join(profile, "companion.db");

export const writeData = (profile: string, state: AppState) =>
  Effect.gen(function* () {
    yield* migrate.pipe(Effect.provideService(References.MinimumLogLevel, "Warn"));
    const db = yield* Db.make;
    yield* db.replace(state);
  }).pipe(Effect.provide(databaseLayer(databaseFile(profile), "write")));

export const readData = (profile: string) =>
  Db.make.pipe(
    Effect.flatMap((db) => db.load),
    Effect.provide(databaseLayer(databaseFile(profile), "read")),
  );

export const dataWhen = (profile: string, message: string, test: (state: AppState) => boolean) =>
  waitFor(
    message,
    readData(profile).pipe(
      Effect.map(Option.filter(test)),
      Effect.orElseSucceed(() => Option.none<AppState>()),
    ),
  );

export const markNewer = (profile: string) =>
  Effect.acquireUseRelease(
    Effect.sync(() => new DatabaseSync(databaseFile(profile))),
    (connection) =>
      Effect.sync(() =>
        connection
          .prepare("insert into __drizzle_migrations (hash, created_at) values (?, ?)")
          .run("from a later release", latestSchema + 1),
      ),
    (connection) => Effect.sync(() => connection.close()),
  );
