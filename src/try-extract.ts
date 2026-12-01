import { readFileSync } from "node:fs";
import { extractReceipt } from "./extract.js";

const base64 = readFileSync("receipt1.jpeg").toString("base64");
const receipt = await extractReceipt(base64);
console.log(JSON.stringify(receipt, null, 2));