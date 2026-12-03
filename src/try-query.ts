import { runReadOnlyQuery } from "./query.js";

console.log(
  runReadOnlyQuery(
    "SELECT store, COUNT(*) AS receipts, SUM(total_cents) / 100.0 AS dollars FROM receipts GROUP BY store",
  ),
);

for (const bad of [
  "DELETE FROM receipts",
  "SELECT 1; DROP TABLE items",
  "UPDATE receipts SET store = 'x'",
  "WITH x AS (SELECT 1) DELETE FROM receipts",
]) {
  try {
    runReadOnlyQuery(bad);
    console.log("NOT BLOCKED:", bad);
  } catch (e) {
    console.log("blocked:", bad, "->", (e as Error).message);
  }
}