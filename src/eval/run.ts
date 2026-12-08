import { mkdirSync, writeFileSync } from "node:fs";
import { EVAL_CHAT_ID } from "./config.js";

const suite = process.argv[2] === "messy" ? "messy" : "clean";
const filter = suite === "messy" ? process.argv[3] : process.argv[2];

process.env.EVAL_DB_PATH = suite === "messy" ? "eval-messy.db" : "eval.db";
const { askGroceries } = await import("../ask.js");
const questionModule = await import("./questions.js");
const questions = suite === "messy" ? questionModule.messyQuestions : questionModule.questions;

const selected = filter ? questions.filter((q) => q.id.includes(filter)) : questions;

type Result = {
  id: string;
  question: string;
  expected: string;
  answer: string;
  passed: boolean;
  seconds: number;
};
const results: Result[] = [];

for (const q of selected) {
  const started = Date.now();
  let answer: string;
  try {
    answer = await askGroceries(q.question, { chatId: EVAL_CHAT_ID });
  } catch (err) {
    answer = `ERROR: ${err instanceof Error ? err.message : String(err)}`;
  }
  const seconds = Math.round((Date.now() - started) / 100) / 10;
  const passed = !answer.startsWith("ERROR:") && q.check(answer);

  results.push({ id: q.id, question: q.question, expected: q.expected, answer, passed, seconds });

  console.log(`${passed ? "PASS" : "FAIL"}  ${q.id}  (${seconds}s)`);
  if (!passed) {
    console.log(`  expected: ${q.expected}`);
    console.log(`  got:      ${answer.replace(/\s+/g, " ").slice(0, 300)}`);
  }
}

const passedCount = results.filter((r) => r.passed).length;
console.log(`\nScore (${suite}): ${passedCount}/${results.length}`);

mkdirSync("eval-results", { recursive: true });
const file = `eval-results/${suite}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(file, JSON.stringify({ suite, score: passedCount, total: results.length, results }, null, 2));
console.log("Saved", file);