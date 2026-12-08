import { getDb } from "./userdb.js";
import { CATEGORIES, type Receipt } from "./schema.js";

export type ItemRow = {
  id: number;
  name: string;
  category: string;
  uncertain: number;
  line_total_cents: number;
  store: string;
  date: string | null;
};

export function saveReceipt(chatId: number, r: Receipt): number {
  const db = getDb(chatId);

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

  const save = db.transaction((receipt: Receipt): number => {
    const result = insertReceipt.run({
      store: receipt.store,
      date: receipt.date,
      subtotalCents: receipt.subtotalCents,
      taxCents: receipt.taxCents,
      totalCents: receipt.totalCents,
      pointsProgram: receipt.pointsProgram,
      pointsEarned: receipt.pointsEarned,
      pointsBalance: receipt.pointsBalance,
      pointsExpiry: receipt.pointsExpiry,
      notes: receipt.notes,
    });
    const receiptId = Number(result.lastInsertRowid);

    for (const item of receipt.items) {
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

  return save(r);
}

export function getItem(chatId: number, id: number): ItemRow | undefined {
  return getDb(chatId)
    .prepare(
      `SELECT i.id, i.name, i.category, i.uncertain, i.line_total_cents,
              r.store, COALESCE(r.date, date(r.created_at)) AS date
       FROM items i JOIN receipts r ON r.id = i.receipt_id
       WHERE i.id = ?`,
    )
    .get(id) as ItemRow | undefined;
}

export function updateItem(
  chatId: number,
  id: number,
  name: string,
  category: string,
): boolean {
  if (!(CATEGORIES as readonly string[]).includes(category)) {
    throw new Error(`Unknown category: ${category}`);
  }
  const cleaned = name.trim().slice(0, 100);
  if (!cleaned) throw new Error("Name is empty");

  const result = getDb(chatId)
    .prepare(`UPDATE items SET name = ?, category = ?, uncertain = 0 WHERE id = ?`)
    .run(cleaned, category, id);
  return result.changes === 1;
}