import { sql } from "drizzle-orm";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { Context, Effect, Schema } from "effect";
import type * as tables from "./schema/tables.ts";

export type Tables = typeof tables;

export type Sqlite = BaseSQLiteDatabase<"async", unknown, Tables>;

export class Database extends Context.Service<Database, Sqlite>()("@pomodoro/db/Database") {}

export class DbError extends Schema.TaggedError<DbError>()("DbError", {
  operation: Schema.String,
  cause: Schema.Defect(),
}) {}

export class StateRejected extends Schema.TaggedError<
  StateRejected,
  { readonly brand: unique symbol }
>()("StateRejected", {
  operation: Schema.String,
  issue: Schema.String,
}) {}

export const attempt = <A>(operation: string, run: () => PromiseLike<A>) =>
  Effect.tryPromise({
    try: async () => run(),
    catch: (cause) => (cause instanceof DbError ? cause : new DbError({ operation, cause })),
  });

export const transaction = <A>(
  database: Sqlite,
  operation: string,
  body: (tx: Sqlite) => Effect.Effect<A, DbError>,
) =>
  Effect.context().pipe(
    Effect.flatMap((context) =>
      attempt(operation, () =>
        database.transaction(async (tx) => {
          await tx.run(sql`pragma defer_foreign_keys = on`);
          return Effect.runPromiseWith(context)(body(tx));
        }),
      ),
    ),
  );
