import { and, eq, max, sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { Effect } from "effect";
import { Database, DbError, type Sqlite, attempt, transaction } from "../database.ts";
import { migrations } from "./migrations.ts";

const journal = sqliteTable("__drizzle_migrations", {
  id: integer("id").primaryKey(),
  hash: text("hash").notNull(),
  created: integer("created_at"),
});

const master = sqliteTable("sqlite_master", {
  type: text("type").notNull(),
  name: text("name").notNull(),
});

export const latestSchema = migrations.at(-1)?.created ?? 0;

export type SchemaStatus = "behind" | "current" | "newer";

export const schemaStatus = Effect.gen(function* () {
  const database = yield* Database;
  const stored = yield* attempt("schema.status", async () => {
    const found = await database
      .select({ name: master.name })
      .from(master)
      .where(and(eq(master.type, "table"), eq(master.name, "__drizzle_migrations")));
    if (found.length === 0) return 0;
    const [last] = await database.select({ created: max(journal.created) }).from(journal);
    return last?.created ?? 0;
  });
  const status: SchemaStatus =
    stored > latestSchema ? "newer" : stored === latestSchema ? "current" : "behind";
  return status;
});

const foreignKeysOn = (database: Sqlite) =>
  attempt("schema.migrate", () => database.all<readonly [number]>(sql`pragma foreign_keys`)).pipe(
    Effect.map((rows) => rows[0]?.[0] === 1),
  );

const setForeignKeys = (database: Sqlite, on: boolean) =>
  attempt("schema.migrate", () =>
    database.run(on ? sql`pragma foreign_keys = on` : sql`pragma foreign_keys = off`),
  );

const withoutForeignKeys = <A, E, R>(database: Sqlite, effect: Effect.Effect<A, E, R>) =>
  Effect.flatMap(foreignKeysOn(database), (on) =>
    on
      ? setForeignKeys(database, false).pipe(
          Effect.andThen(effect),
          Effect.ensuring(Effect.orDie(setForeignKeys(database, true))),
        )
      : effect,
  );

const checkForeignKeys = (tx: Sqlite) =>
  attempt("schema.migrate", () => tx.all(sql`pragma foreign_key_check`)).pipe(
    Effect.filterOrFail(
      (broken) => broken.length === 0,
      (broken) =>
        new DbError({
          operation: "schema.migrate",
          cause: new Error(`${broken.length} rows point at rows that do not exist`),
        }),
    ),
  );

export const migrate = Effect.gen(function* () {
  const database = yield* Database;
  const applied = yield* withoutForeignKeys(
    database,
    transaction(database, "schema.migrate", (tx) =>
      Effect.gen(function* () {
        yield* attempt("schema.migrate", () =>
          tx.run(
            sql`create table if not exists ${journal} (id integer primary key, hash text not null, created_at numeric)`,
          ),
        );
        const [last] = yield* attempt("schema.migrate", () =>
          tx.select({ created: max(journal.created) }).from(journal),
        );
        const stored = last?.created ?? 0;
        const pending = migrations.filter((migration) => migration.created > stored);
        for (const migration of pending) {
          for (const statement of migration.statements)
            yield* attempt("schema.migrate", () => tx.run(sql.raw(statement)));
          yield* attempt("schema.migrate", () =>
            tx.insert(journal).values({ hash: migration.hash, created: migration.created }),
          );
        }
        if (pending.length > 0) yield* checkForeignKeys(tx);
        return pending.length;
      }),
    ),
  );
  if (applied > 0)
    yield* Effect.logInfo("Applied database migrations").pipe(
      Effect.annotateLogs({ applied, schema: latestSchema }),
    );
});
