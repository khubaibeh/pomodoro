import { Database, DbError } from "@pomodoro/db/database";
import { drizzleOver } from "@pomodoro/db/node";
import { Effect, Layer } from "effect";
import { DatabaseSync } from "node:sqlite";

export type Access = "write" | "read";

const failed = (cause: unknown) => new DbError({ operation: "open", cause });

const configure = (connection: DatabaseSync, access: Access) => {
  connection.exec("pragma foreign_keys = on");
  if (access === "write") connection.exec("pragma journal_mode = wal; pragma synchronous = normal");
  else connection.exec("pragma schema_version");
};

export const databaseLayer = (path: string, access: Access) =>
  Layer.effect(
    Database,
    Effect.acquireRelease(
      Effect.try({
        try: () => new DatabaseSync(path, { readOnly: access === "read", timeout: 5000 }),
        catch: failed,
      }),
      (connection) => Effect.sync(() => connection.close()),
    ).pipe(
      Effect.tap((connection) =>
        Effect.try({ try: () => configure(connection, access), catch: failed }),
      ),
      Effect.map(drizzleOver),
    ),
  );
