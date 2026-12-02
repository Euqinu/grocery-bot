import { extractReceipt, reverifyReceipt } from "./extract.js";
import { checkReceipt, type Problem } from "./validate.js";
import type { Receipt } from "./schema.js";

const MAX_RETRIES = 2;

export type ReadResult = { receipt: Receipt; problems: Problem[]; retries: number };

export async function readReceipt(imageBase64: string): Promise<ReadResult> {
  let current = await extractReceipt(imageBase64);
  let currentProblems = checkReceipt(current);
  let best = { receipt: current, problems: currentProblems };
  let retries = 0;

  while (currentProblems.length > 0 && retries < MAX_RETRIES) {
    retries++;
    current = await reverifyReceipt(imageBase64, current, currentProblems);
    currentProblems = checkReceipt(current);
    if (currentProblems.length <= best.problems.length) {
      best = { receipt: current, problems: currentProblems };
    }
  }
  return { ...best, retries };
}