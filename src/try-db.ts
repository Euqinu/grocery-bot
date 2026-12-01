import { db, saveReceipt } from "./db.js";

const id = saveReceipt({
  store: "Test Store",
  date: "2026-11-30",
  items: [
    { rawText: "ORG BANANAS", name: "Organic bananas", quantity: 2.8, lineTotalCents: 207, category: "produce", uncertain: false },
    { rawText: "COUPON", name: "Coupon", quantity: 1, lineTotalCents: -50, category: "other", uncertain: false },
  ],
  subtotalCents: 157,
  taxCents: 0,
  totalCents: 157,
  pointsProgram: null,
  pointsEarned: null,
  pointsBalance: null,
  pointsExpiry: null,
  notes: null,
});

console.log("saved receipt id:", id);
console.log(db.prepare("SELECT id, store, total_cents FROM receipts").all());
console.log(db.prepare("SELECT name, line_total_cents FROM items WHERE receipt_id = ?").all(id));