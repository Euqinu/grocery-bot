process.env.DATA_DIR = "eval-users";
const { getBotName, setBotName } = await import("./profile.js");

console.log(getBotName(5));                        // null (no file yet)
console.log(setBotName(5, "  Pip\nthe   Great  ")); // "Pip the Great"
console.log(getBotName(5));                        // "Pip the Great"
console.log(setBotName(5, "   "));                 // null (rejected)
console.log(setBotName(5, "x".repeat(50)));        // 20 x's