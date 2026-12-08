import { z } from "zod";

export const CATEGORIES = [
  "produce", "dairy_eggs", "meat_seafood", "bakery", "pantry",
  "frozen", "beverages", "snacks", "household", "personal_care", "other",
] as const;

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  produce: "Produce",
  dairy_eggs: "Dairy & eggs",
  meat_seafood: "Meat & seafood",
  bakery: "Bakery",
  pantry: "Pantry",
  frozen: "Frozen",
  beverages: "Beverages",
  snacks: "Snacks",
  household: "Household",
  personal_care: "Personal care",
  other: "Other",
};

export function categoryLabel(code: string): string {
  return (CATEGORY_LABELS as Record<string, string>)[code] ?? code;
}

const DateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const ItemSchema = z.object({
  rawText: z.string().describe("Item text exactly as printed on the receipt"),
  name: z.string().describe("Cleaned, readable name, e.g. 'Boneless chicken breast'"),
  quantity: z.number().positive().describe("Count, or weight if sold by weight; 1 if unclear"),
  lineTotalCents: z.number().int().describe("Final price for this line in integer cents; negative for discounts and coupons"),
  category: z.enum(CATEGORIES),
  uncertain: z.boolean().describe("true if the text was hard to read or this item/price is a guess"),
});

export const ReceiptSchema = z.object({
  store: z.string(),
  date: DateString.nullable().describe("YYYY-MM-DD, or null if not visible"),
  items: z.array(ItemSchema),
  subtotalCents: z.number().int().nullable(),
  taxCents: z.number().int().nullable(),
  totalCents: z.number().int(),
  pointsProgram: z.string().nullable().describe("Loyalty program name if printed, e.g. 'Fuel Points'"),
  pointsEarned: z.number().nullable(),
  pointsBalance: z.number().nullable(),
  pointsExpiry: DateString.nullable(),
  notes: z.string().nullable().describe("Anything odd: faded text, cut-off receipt, unreadable section"),
});

export type Receipt = z.infer<typeof ReceiptSchema>;