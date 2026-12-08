import { rmSync } from "node:fs";
import { EVAL_CHAT_ID } from "./config.js";

const suite = process.argv[2] === "messy" ? "messy" : "clean";
const DB_FILE = suite === "messy" ? "eval-messy.db" : "eval.db";

for (const f of [DB_FILE, `${DB_FILE}-wal`, `${DB_FILE}-shm`]) {
  rmSync(f, { force: true });
}

process.env.EVAL_DB_PATH = DB_FILE;
const { saveReceipt } = await import("../db.js");
const { getDb } = await import("../userdb.js");
const fixtureModule = await import("./fixtures.js");
const data = suite === "messy" ? fixtureModule.messyFixtures : fixtureModule.fixtures;

for (const r of data) saveReceipt(EVAL_CHAT_ID, r);

const db = getDb(EVAL_CHAT_ID);

if (suite === "messy") {
  // The receipt with no date falls back to its save date; pin that date so the answer is fixed
  db.prepare("UPDATE receipts SET created_at = ? WHERE date IS NULL").run("2026-11-25 18:00:00");
}

console.log(suite, db.prepare("SELECT COUNT(*) AS receipts, SUM(total_cents) AS total_cents FROM receipts").get());