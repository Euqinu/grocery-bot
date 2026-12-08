import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const chatId = Number(process.argv[2]);
if (!Number.isSafeInteger(chatId)) {
  throw new Error("Usage: node --import tsx src/migrate-legacy.ts <chat id>");
}

const source = process.env.LEGACY_DB_PATH ?? "/data/grocery.db";
const dataDir = process.env.DATA_DIR ?? "users";
const target = path.join(dataDir, `${chatId}.db`);

if (!fs.existsSync(source)) throw new Error(`No old database found at ${source}`);
if (fs.existsSync(target)) throw new Error(`${target} already exists. Not overwriting it.`);

fs.mkdirSync(dataDir, { recursive: true });

const countOf = (db: Database.Database, table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

const old = new Database(source, { readonly: true, fileMustExist: true });
const before = { receipts: countOf(old, "receipts"), items: countOf(old, "items") };
old.prepare("VACUUM INTO ?").run(target);
old.close();

const copy = new Database(target, { readonly: true });
const after = { receipts: countOf(copy, "receipts"), items: countOf(copy, "items") };
copy.close();

console.log("old:", before, "new:", after);
if (before.receipts !== after.receipts || before.items !== after.items) {
  throw new Error("Row counts differ. Do not use the new file.");
}
console.log(`Done. Restart the app so it opens ${target}.`);