import { ReceiptSchema } from "./schema.js";

const sample = {
  store: "Ralphs",
  date: "2026-11-29",
  items: [
    { rawText: "ORG BNLS CHKN BRST", name: "Chicken breast", quantity: 1, lineTotalCents: 899, category: "meat_seafood", uncertain: false },
    { rawText: "COUPON", name: "Coupon", quantity: 1, lineTotalCents: -150, category: "other", uncertain: false },
  ],
  subtotalCents: 749,
  taxCents: 0,
  totalCents: 749,
  pointsProgram: "Fuel Points",
  pointsEarned: 7,
  pointsBalance: 340,
  pointsExpiry: null,
  notes: null,
};

console.log(ReceiptSchema.safeParse(sample).success); // true
console.log(ReceiptSchema.safeParse({ ...sample, totalCents: 7.49 }).error?.issues); // fails: not an integer
console.log(ReceiptSchema.safeParse({ ...sample, date: "11/29/26" }).error?.issues); // fails: date format