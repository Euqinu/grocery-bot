import { db } from "./db.js";

console.log(db.prepare("SELECT id, store, date, total_cents, created_at FROM receipts").all());
console.log(db.prepare("SELECT COUNT(*) AS items FROM items").get());