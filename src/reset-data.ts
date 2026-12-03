import { db } from "./db.js";

if (process.argv[2] !== "--yes") {
  console.log("This deletes ALL receipts and items. Run again with --yes to confirm.");
  process.exit(1);
}

const count = () =>
  db
    .prepare("SELECT (SELECT COUNT(*) FROM receipts) AS receipts, (SELECT COUNT(*) FROM items) AS items")
    .get();

console.log("before:", count());
db.exec("DELETE FROM items; DELETE FROM receipts;");
console.log("after: ", count());