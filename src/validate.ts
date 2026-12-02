import type { Receipt } from "./schema.js";

export type Problem = {
  kind: "items_vs_subtotal" | "subtotal_plus_tax_vs_total" | "items_vs_total";
  message: string;
};

const fmt = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export function checkReceipt(r: Receipt): Problem[] {
  const problems: Problem[] = [];
  const itemsSum = r.items.reduce((sum, item) => sum + item.lineTotalCents, 0);

  if (r.subtotalCents !== null) {
    if (itemsSum !== r.subtotalCents) {
      problems.push({
        kind: "items_vs_subtotal",
        message: `The items add up to ${fmt(itemsSum)}, but the subtotal on the receipt is ${fmt(r.subtotalCents)}.`,
      });
    }
    if (r.taxCents !== null && r.subtotalCents + r.taxCents !== r.totalCents) {
      problems.push({
        kind: "subtotal_plus_tax_vs_total",
        message: `Subtotal ${fmt(r.subtotalCents)} plus tax ${fmt(r.taxCents)} is ${fmt(r.subtotalCents + r.taxCents)}, but the total is ${fmt(r.totalCents)}.`,
      });
    }
  } else {
    const expected = itemsSum + (r.taxCents ?? 0);
    if (expected !== r.totalCents) {
      problems.push({
        kind: "items_vs_total",
        message: `No subtotal was found. The items${r.taxCents !== null ? " plus tax" : ""} add up to ${fmt(expected)}, but the total is ${fmt(r.totalCents)}.`,
      });
    }
  }

  return problems;
}