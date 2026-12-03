export const DB_DOC = `You can query a SQLite database of the user's grocery receipts.

TABLE receipts
  id INTEGER, store TEXT, date TEXT (YYYY-MM-DD, can be NULL),
  subtotal_cents INTEGER, tax_cents INTEGER, total_cents INTEGER,
  points_program TEXT, points_earned REAL, points_balance REAL, points_expiry TEXT,
  notes TEXT, created_at TEXT (UTC timestamp of when the receipt was saved)

TABLE items
  id INTEGER, receipt_id INTEGER (references receipts.id), raw_text TEXT,
  name TEXT (cleaned product name), quantity REAL, line_total_cents INTEGER,
  category TEXT, uncertain INTEGER (1 = the reading was unsure)

Rules:
- All money columns are integer CENTS. Divide by 100.0 to report dollars.
- Negative line_total_cents are discounts or coupons.
- category is one of: produce, dairy_eggs, meat_seafood, bakery, pantry, frozen, beverages, snacks, household, personal_care, other.
- The receipt date can be NULL. Use COALESCE(r.date, date(r.created_at)) when you need a date.
- quantity can be a count (3 cucumbers) or a weight in pounds (2.8 lb bananas); it does not say which.
- Product names are not standardized across receipts ("Organic bananas" vs "Bananas"). Match with LIKE '%word%' and say when matching may be imperfect.
- Store names can vary slightly ("Walmart" vs "Walmart Supercenter"). Match loosely.
- Only SELECT queries are allowed.`;