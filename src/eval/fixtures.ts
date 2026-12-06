import type { Receipt } from "../schema.js";

type Item = Receipt["items"][number];

const item = (
  name: string,
  quantity: number,
  cents: number,
  category: Item["category"],
  uncertain = false,
  rawText?: string,
): Item => ({
  rawText: rawText ?? name.toUpperCase(),
  name,
  quantity,
  lineTotalCents: cents,
  category,
  uncertain,
});

const receipt = (store: string, date: string | null, items: Item[]): Receipt => {
  const total = items.reduce((sum, i) => sum + i.lineTotalCents, 0);
  return {
    store,
    date,
    items,
    subtotalCents: total,
    taxCents: 0,
    totalCents: total,
    pointsProgram: null,
    pointsEarned: null,
    pointsBalance: null,
    pointsExpiry: null,
    notes: null,
  };
};

export const fixtures: Receipt[] = [
  receipt("Ralphs", "2026-11-03", [
    item("Organic bananas", 2.5, 185, "produce"),
    item("Whole milk", 1, 449, "dairy_eggs"),
    item("Eggs", 1, 399, "dairy_eggs"),
    item("Chicken breast", 1, 1099, "meat_seafood"),
  ]),
  receipt("Trader Joe's", "2026-11-10", [
    item("Bananas", 1.8, 149, "produce"),
    item("Avocado", 3, 297, "produce"),
    item("Whole milk", 1, 399, "dairy_eggs"),
    item("Greek yogurt", 2, 598, "dairy_eggs"),
    item("Sourdough bread", 1, 549, "bakery"),
  ]),
  receipt("Walmart", "2026-11-21", [
    item("Eggs", 1, 429, "dairy_eggs"),
    item("Toilet paper", 1, 1299, "household"),
    item("Coupon - toilet paper", 1, -200, "other"),
    item("Cucumber", 3, 174, "produce"),
    item("Orange juice", 1, 499, "beverages"),
  ]),
  receipt("Ralphs", "2026-12-01", [
    item("Whole milk", 1, 469, "dairy_eggs"),
    item("Eggs", 1, 449, "dairy_eggs"),
    item("Chocolate chip cookies", 1, 379, "snacks"),
    item("Red onion", 1.2, 120, "produce"),
  ]),
  receipt("Costco", "2026-12-02", [
    item("Sparkling water", 1, 1199, "beverages"),
    item("Rotisserie chicken", 1, 599, "meat_seafood"),
    item("Paper towels", 1, 2199, "household"),
  ]),
  
];

export const messyFixtures: Receipt[] = [
  receipt("Walmart Supercenter", "2026-11-05", [
    item("Eggs, large, 12 ct", 1, 349, "dairy_eggs", false, "GV LG EGGS 12CT"),
    item("Bananas", 2.1, 125, "produce"),
    item("Milk 2%", 1, 389, "dairy_eggs"),
    item("Chicken thighs", 1, 799, "meat_seafood"),
  ]),
  receipt("Walmart", "2026-11-19", [
    item("Large eggs", 1, 379, "dairy_eggs"),
    item("Bananas", 1.9, 118, "produce"),
    item("Milk 2%", 1, 399, "dairy_eggs"),
    item("Snack bar", 1, 299, "snacks", true, "SNK BR"),
  ]),
  receipt("RALPHS", null, [
    item("Eggs", 1, 429, "dairy_eggs"),
    item("Organic bananas", 1.6, 170, "produce"),
    item("Milk 2%", 1, 419, "dairy_eggs"),
    item("Coffee", 1, 899, "beverages"),
    item("Coffee", 1, 899, "beverages"),
  ]),
  receipt("Ralphs", "2026-12-02", [
    item("Large eggs", 1, 459, "dairy_eggs"),
    item("Milk 2%", 1, 429, "dairy_eggs"),
    item("Bananas", 2.0, 138, "produce"),
    item("Coffee", 1, 949, "beverages"),
  ]),
];