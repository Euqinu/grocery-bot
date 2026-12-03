import Database from "better-sqlite3";
import "./db.js"; // make sure the database file and tables exist first

const MAX_ROWS = 50;

const readDb = new Database(process.env.DB_PATH ?? "grocery.db", {
  readonly: true,
  fileMustExist: true,
});

export type QueryResult = {
  rows: Record<string, unknown>[];
  truncated: boolean;
};

export function runReadOnlyQuery(sql: string): QueryResult {
  if (!/^\s*(select|with)\b/i.test(sql)) {
    throw new Error("Only SELECT queries are allowed.");
  }

  const stmt = readDb.prepare(sql); 
  if (!stmt.reader) {
    throw new Error("Only queries that return rows are allowed.");
  }

  const rows: Record<string, unknown>[] = [];
  let truncated = false;
  for (const row of stmt.iterate() as IterableIterator<Record<string, unknown>>) {
    if (rows.length >= MAX_ROWS) {
      truncated = true;
      break;
    }
    rows.push(row);
  }
  return { rows, truncated };
}