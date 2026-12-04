import { mkdirSync, writeFileSync } from "node:fs";


process.env.DB_PATH = "eval.db";
const { askGroceries } = await import("../ask.js");
const { questions } = await import("./questions.js");


const only = process.argv[2];
const selected = only ? questions.filter((q) => q.id.includes(only)) : questions;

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
    answer = await askGroceries(q.question);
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
console.log(`\nScore: ${passedCount}/${results.length}`);

mkdirSync("eval-results", { recursive: true });
const file = `eval-results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(file, JSON.stringify({ score: passedCount, total: results.length, results }, null, 2));
console.log("Saved", file);