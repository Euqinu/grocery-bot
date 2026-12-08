import { getDb, userExists } from "./userdb.js";

const chatId = Number(process.argv[2]);
if (!Number.isSafeInteger(chatId)) throw new Error("Usage: npx tsx src/show.ts <chat id>");
if (!userExists(chatId)) throw new Error(`No data found for chat ${chatId}`);

const db = getDb(chatId);

type ReceiptRow = { id: number; store: string; date: string; total_cents: number };
type ItemRow = {
  id: number;
  name: string;
  quantity: number;
  line_total_cents: number;
  category: string;
  uncertain: number;
};

const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const receipts = db
  .prepare(
    `SELECT id, store, COALESCE(date, date(created_at)) AS date, total_cents
     FROM receipts ORDER BY id DESC LIMIT 5`,
  )
  .all() as ReceiptRow[];

for (const r of receipts) {
  console.log(`\n#${r.id}  ${r.store}  ${r.date}  ${dollars(r.total_cents)}`);

  const items = db
    .prepare(
      `SELECT id, name, quantity, line_total_cents, category, uncertain
       FROM items WHERE receipt_id = ? ORDER BY id`,
    )
    .all(r.id) as ItemRow[];

  for (const i of items) {
    console.log(
      `  [${i.id}] ${i.uncertain ? "? " : ""}${i.name} x${i.quantity}  ${dollars(i.line_total_cents)}  ${i.category}`,
    );
  }
}