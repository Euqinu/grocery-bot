import { getReadDb } from "./userdb.js";

const MAX_ROWS = 50;

export type QueryResult = {
  rows: Record<string, unknown>[];
  truncated: boolean;
};

export function runReadOnlyQuery(chatId: number, sql: string) : QueryResult {
  if (!/^\s*(select|with)\b/i.test(sql)) {
    throw new Error("Only SELECT queries are allowed.");
  }
  const readDb = getReadDb(chatId);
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