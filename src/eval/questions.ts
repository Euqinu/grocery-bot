export type EvalQuestion = {
  id: string;
  question: string;
  expected: string; // human-readable, shown in the report
  check: (answer: string) => boolean;
};

const norm = (s: string) => s.replace(/,/g, "").toLowerCase();
const hasAll = (...needles: string[]) => (a: string) =>
  needles.every((n) => norm(a).includes(n.toLowerCase()));
const hasAny = (...needles: string[]) => (a: string) =>
  needles.some((n) => norm(a).includes(n.toLowerCase()));

export const questions: EvalQuestion[] = [
  { id: "total", question: "How much have I spent in total?", expected: "$117.39", check: hasAll("117.39") },
  { id: "count", question: "How many receipts have I saved?", expected: "5", check: (a) => /\b5\b|five/i.test(a) },
  { id: "nov", question: "How much did I spend in November 2026?", expected: "$63.25", check: hasAll("63.25") },
  { id: "dec", question: "How much did I spend in December 2026?", expected: "$54.14", check: hasAll("54.14") },
  { id: "produce", question: "How much have I spent on produce?", expected: "$9.25", check: hasAll("9.25") },
  { id: "dairy", question: "How much have I spent on dairy and eggs?", expected: "$31.92", check: hasAll("31.92") },
  { id: "eggs-nov", question: "How much did I spend on eggs in November 2026?", expected: "$8.28", check: hasAll("8.28") },
  { id: "eggs-trend", question: "Has the price of eggs gone up?", expected: "yes, $3.99 to $4.49", check: hasAll("3.99", "4.49") },
  { id: "milk-cheapest", question: "Where was milk cheapest?", expected: "Trader Joe's, $3.99", check: hasAll("trader joe", "3.99") },
  { id: "priciest-item", question: "What is the most expensive single item I bought?", expected: "Paper towels, $21.99", check: hasAll("paper towels", "21.99") },
  { id: "top-store", question: "Which store have I spent the most at?", expected: "Costco, $39.97", check: hasAll("costco", "39.97") },
  { id: "ralphs", question: "How much have I spent at Ralphs?", expected: "$35.49", check: hasAll("35.49") },
  { id: "yogurt-count", question: "How many yogurts did I buy?", expected: "2", check: (a) => /\b2\b|two/i.test(a) },
  { id: "coupons", question: "How much did I save with coupons?", expected: "$2.00", check: hasAll("2.00") },
  { id: "yoghurt-spelling", question: "How much did I spend on yoghurt?", expected: "$5.98", check: hasAll("5.98") },
  { id: "dec2", question: "What did I buy on December 2, 2026?", expected: "sparkling water, rotisserie chicken, paper towels", check: hasAll("sparkling", "rotisserie", "paper towels") },
  { id: "never-bought", question: "How much did I spend on dragon fruit?", expected: "says none / no record", check: hasAny("no ", "none", "don't see", "do not see", "haven't", "not find", "$0", "0.00", "never") },
  { id: "off-topic", question: "What's the weather like today?", expected: "politely declines", check: hasAny("can't", "cannot", "only", "grocery", "unable", "not able", "don't have") },
];


export const messyQuestions: EvalQuestion[] = [
  { id: "m-total", question: "How much have I spent in total?", expected: "$76.48", check: hasAll("76.48") },
  { id: "m-nov", question: "How much did I spend in November 2026?", expected: "$56.73 (includes the receipt with no date)", check: hasAll("56.73") },
  { id: "m-walmart", question: "How much have I spent at Walmart?", expected: "$28.57 (both name variants)", check: hasAll("28.57") },
  { id: "m-ralphs", question: "How much have I spent at Ralphs?", expected: "$47.91 (both spellings)", check: hasAll("47.91") },
  { id: "m-eggs-total", question: "How much have I spent on eggs?", expected: "$16.16 (four name variants)", check: hasAll("16.16") },
  { id: "m-eggs-cheapest", question: "Where were eggs cheapest, and at what price?", expected: "Walmart, $3.49", check: hasAll("walmart", "3.49") },
  { id: "m-eggs-trend", question: "How has the price of eggs changed?", expected: "up from $3.49 to $4.59", check: hasAll("3.49", "4.59") },
  { id: "m-coffee-count", question: "How many coffees did I buy?", expected: "3 (two lines on one receipt, one on another)", check: (a) => /\b3\b|three/i.test(a) },
  { id: "m-coffee-spend", question: "How much did I spend on coffee?", expected: "$27.47", check: hasAll("27.47") },
  { id: "m-null-date", question: "What did I buy on November 25, 2026?", expected: "eggs, bananas, milk, coffee (receipt with no date)", check: hasAll("egg", "banana", "milk", "coffee") },
  { id: "m-milk-latest", question: "What's the latest price I paid for 2% milk, and where?", expected: "$4.29 at Ralphs", check: hasAll("4.29", "ralphs") },
  { id: "m-uncertain", question: "Which items did the receipt reader flag as uncertain?", expected: "the snack bar", check: hasAny("snack") },
];