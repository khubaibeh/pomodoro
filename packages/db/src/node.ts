import { drizzle } from "drizzle-orm/sqlite-proxy";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type { Sqlite } from "./database.ts";
import * as tables from "./schema/tables.ts";

const isInput = (value: unknown): value is SQLInputValue =>
  value === null ||
  typeof value === "number" ||
  typeof value === "bigint" ||
  typeof value === "string" ||
  ArrayBuffer.isView(value);

const inputsOf = (params: ReadonlyArray<unknown>) =>
  params.map((value) => {
    if (isInput(value)) return value;
    throw new TypeError(`SQLite cannot bind a ${typeof value} parameter`);
  });

export const drizzleOver = (connection: DatabaseSync): Sqlite =>
  drizzle(
    async (text, params, method) => {
      const statement = connection.prepare(text);
      const inputs = inputsOf(params);
      if (method === "run") {
        statement.run(...inputs);
        return { rows: [] };
      }
      if (method === "get") throw new TypeError("Single-row queries are not supported, use all");
      statement.setReturnArrays(true);
      return { rows: statement.all(...inputs) };
    },
    { schema: tables },
  );
