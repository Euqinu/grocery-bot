import { rmSync } from "node:fs";

const DB_FILE = "eval.db";
for (const f of [DB_FILE, `${DB_FILE}-wal`, `${DB_FILE}-shm`]) {
  rmSync(f, { force: true });
}


process.env.DB_PATH = DB_FILE;
const { saveReceipt, db } = await import("../db.js");
const { fixtures } = await import("./fixtures.js");

for (const r of fixtures) saveReceipt(r);

console.log(db.prepare("SELECT COUNT(*) AS receipts, SUM(total_cents) AS total_cents FROM receipts").get());