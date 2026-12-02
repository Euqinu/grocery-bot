import { readFileSync } from "node:fs";
import { extractReceipt, reverifyReceipt } from "./extract.js";
import { checkReceipt } from "./validate.js";

const b64 = readFileSync("receipt1.jpeg").toString("base64");
const receipt = await extractReceipt(b64);
console.log("first read problems:", checkReceipt(receipt));

// Simulate a misread: add $1.00 to the first item
const tampered = {
  ...receipt,
  items: receipt.items.map((it, i) => (i === 0 ? { ...it, lineTotalCents: it.lineTotalCents + 100 } : it)),
};
const problems = checkReceipt(tampered);
console.log("after tampering:", problems);

const fixed = await reverifyReceipt(b64, tampered, problems);
console.log("after re-read:", checkReceipt(fixed));
console.log("first item before/after:", receipt.items[0]?.lineTotalCents, fixed.items[0]?.lineTotalCents);