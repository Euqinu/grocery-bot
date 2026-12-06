import { Bot, InlineKeyboard } from "grammy";
import { randomUUID } from "node:crypto";
import { readReceipt } from "./pipeline.js"; // CHANGED: was extractReceipt + checkReceipt
import { saveReceipt } from "./db.js";
import { askGroceries } from "./ask.js"; 
import type { Receipt } from "./schema.js";
import { getHistory, remember, forget } from "./memory.js";

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  throw new Error("Telegram token not found");
}
if (!process.env.ANTHROPIC_API_KEY) {
  throw new Error("ANTHROPIC_API_KEY not found");
}

const bot = new Bot(token);
const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const pending = new Map<string, Receipt>();

bot.on("message:photo", async (ctx) => {
  await ctx.reply("Reading your receipt...");

  try {
    const file = await ctx.getFile();
    const url = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Telegram download failed: ${res.status}`);
    const base64 = Buffer.from(await res.arrayBuffer()).toString("base64");

  
    const { receipt, problems, retries } = await readReceipt(base64);

    const lines = receipt.items.map(
      (i) => `${i.uncertain ? "? " : ""}${i.name}: ${dollars(i.lineTotalCents)}`,
    );

    
    const fixedNote =
      retries > 0 && problems.length === 0
        ? "\n\n🔁 The totals didn't add up at first, so I re-read the receipt."
        : "";

    const warning = problems.length
      ? `\n\n⚠️ Please double-check:\n${problems.map((p) => `- ${p.message}`).join("\n")}`
      : "";

    const id = randomUUID();
    pending.set(id, receipt);

    const keyboard = new InlineKeyboard()
      .text("✅ Save", `save:${id}`)
      .text("🗑 Discard", `discard:${id}`);

    await ctx.reply(
      `${receipt.store} · ${receipt.date ?? "no date"}\n\n${lines.join("\n")}\n\nTotal: ${dollars(receipt.totalCents)}${fixedNote}${warning}`, // CHANGED: ${fixedNote}
      { reply_markup: keyboard },
    );
  } catch (err) {
    console.error("Receipt failed:", err);
    await ctx.reply("Sorry, I couldn't read that receipt. Try again with a clearer photo.");
  }
});



bot.callbackQuery(/^save:(.+)$/, async (ctx) => {
  const id = ctx.match[1];
  const receipt = id ? pending.get(id) : undefined;
  if (!id || !receipt) {
    await ctx.answerCallbackQuery({ text: "This receipt expired. Please send the photo again." });
    return;
  }
  const receiptId = saveReceipt(receipt);
  pending.delete(id);
  await ctx.answerCallbackQuery({ text: "Saved" });
  await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() });
  await ctx.reply(`Saved as receipt #${receiptId}.`);
});

bot.callbackQuery(/^discard:(.+)$/, async (ctx) => {
  const id = ctx.match[1];
  if (id) pending.delete(id);
  await ctx.answerCallbackQuery({ text: "Discarded" });
  await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() });
});

bot.command("new", async (ctx) => {
  forget(ctx.chat.id);
  await ctx.reply("Okay, starting a fresh conversation.");
});

bot.on("message:text", async (ctx) => {
  const chatId = ctx.chat.id;
  const question = ctx.message.text;

  await ctx.replyWithChatAction("typing");

  try {
    const history = getHistory(chatId);
    const answer = await askGroceries(question, history);
    remember(chatId, question, answer);
    await ctx.reply(answer);
  } catch (err) {
    console.error(err);
    await ctx.reply("Sorry, something went wrong answering that.");
  }
});

bot.catch((err) => {
  console.error("Bot error:", err.error);
});

process.once("SIGINT", () => bot.stop());
process.once("SIGTERM", () => bot.stop());

console.log("Bot starting...");
bot.start();