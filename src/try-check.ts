import { checkReceipt } from "./validate.js";
import type { Receipt } from "./schema.js";

const good: Receipt = {
  store: "Walmart",
  date: null,
  items: [
    { rawText: "A", name: "A", quantity: 1, lineTotalCents: 550, category: "other", uncertain: false },
    { rawText: "B", name: "B", quantity: 1, lineTotalCents: 207, category: "other", uncertain: false },
  ],
  subtotalCents: 757,
  taxCents: 54,
  totalCents: 811,
  pointsProgram: null,
  pointsEarned: null,
  pointsBalance: null,
  pointsExpiry: null,
  notes: null,
};

console.log("good:", checkReceipt(good));

const bad: Receipt = {
  ...good,
  items: [{ ...good.items[0]!, lineTotalCents: 580 }, good.items[1]!],
};
console.log("bad:", checkReceipt(bad));