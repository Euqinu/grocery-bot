import Database from "better-sqlite3";
import type { Receipt } from "./schema.js";

export const db = new Database(process.env.DB_PATH ?? "grocery.db");
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS receipts (
    id INTEGER PRIMARY KEY,
    store TEXT NOT NULL,
    date TEXT,
    subtotal_cents INTEGER,
    tax_cents INTEGER,
    total_cents INTEGER NOT NULL,
    points_program TEXT,
    points_earned REAL,
    points_balance REAL,
    points_expiry TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY,
    receipt_id INTEGER NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
    raw_text TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity REAL NOT NULL,
    line_total_cents INTEGER NOT NULL,
    category TEXT NOT NULL,
    uncertain INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_items_receipt ON items(receipt_id);
`);

const insertReceipt = db.prepare(`
  INSERT INTO receipts
    (store, date, subtotal_cents, tax_cents, total_cents,
     points_program, points_earned, points_balance, points_expiry, notes)
  VALUES
    (@store, @date, @subtotalCents, @taxCents, @totalCents,
     @pointsProgram, @pointsEarned, @pointsBalance, @pointsExpiry, @notes)
`);

const insertItem = db.prepare(`
  INSERT INTO items
    (receipt_id, raw_text, name, quantity, line_total_cents, category, uncertain)
  VALUES
    (@receiptId, @rawText, @name, @quantity, @lineTotalCents, @category, @uncertain)
`);

export const saveReceipt = db.transaction((r: Receipt): number => {
  const result = insertReceipt.run({
    store: r.store,
    date: r.date,
    subtotalCents: r.subtotalCents,
    taxCents: r.taxCents,
    totalCents: r.totalCents,
    pointsProgram: r.pointsProgram,
    pointsEarned: r.pointsEarned,
    pointsBalance: r.pointsBalance,
    pointsExpiry: r.pointsExpiry,
    notes: r.notes,
  });
  const receiptId = Number(result.lastInsertRowid);

  for (const item of r.items) {
    insertItem.run({
      receiptId,
      rawText: item.rawText,
      name: item.name,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
      category: item.category,
      uncertain: item.uncertain ? 1 : 0,
    });
  }
  return receiptId;
});

import { CATEGORIES } from "./schema.js";

export type ItemRow = {
  id: number;
  name: string;
  category: string;
  uncertain: number;
  line_total_cents: number;
  store: string;
  date: string | null;
};

export function getItem(id: number): ItemRow | undefined {
  return db
    .prepare(
      `SELECT i.id, i.name, i.category, i.uncertain, i.line_total_cents,
              r.store, COALESCE(r.date, date(r.created_at)) AS date
       FROM items i JOIN receipts r ON r.id = i.receipt_id
       WHERE i.id = ?`,
    )
    .get(id) as ItemRow | undefined;
}

export function updateItem(id: number, name: string, category: string): boolean {
  if (!(CATEGORIES as readonly string[]).includes(category)) {
    throw new Error(`Unknown category: ${category}`);
  }
  const cleaned = name.trim().slice(0, 100);
  if (!cleaned) throw new Error("Name is empty");

  const result = db
    .prepare(`UPDATE items SET name = ?, category = ?, uncertain = 0 WHERE id = ?`)
    .run(cleaned, category, id);
  return result.changes === 1;
}