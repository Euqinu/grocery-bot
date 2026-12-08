import { getDb, getReadDb } from "./userdb.js";

const a = getDb(111);
const b = getDb(222);

a.prepare("INSERT INTO receipts (store, total_cents) VALUES (?, ?)").run("Ralphs", 1000);

console.log("A sees", a.prepare("SELECT COUNT(*) AS n FROM receipts").get());
console.log("B sees", b.prepare("SELECT COUNT(*) AS n FROM receipts").get());
console.log("A read-only sees", getReadDb(111).prepare("SELECT COUNT(*) AS n FROM receipts").get());

try {
  getReadDb(111).prepare("DELETE FROM receipts").run();
} catch (e) {
  console.log("write blocked:", (e as Error).message);
}