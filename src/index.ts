import { Bot, InlineKeyboard } from "grammy";
import { randomUUID } from "node:crypto";
import { readReceipt } from "./pipeline.js"; // CHANGED: was extractReceipt + checkReceipt
import { askGroceries } from "./ask.js";
import type { Receipt } from "./schema.js";
import { getHistory, remember, forget } from "./memory.js";
import { saveReceipt, getItem, updateItem } from "./db.js";
import { storeProposal, takeProposal, type FixProposal } from "./fix.js";
import { categoryLabel } from "./schema.js";

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  throw new Error("Telegram token not found");
}
if (!process.env.ANTHROPIC_API_KEY) {
  throw new Error("ANTHROPIC_API_KEY not found");
}

const bot = new Bot(token);
const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const pending = new Map<string, { chatId: number; receipt: Receipt }>();

bot.on("message:photo", async (ctx) => {
  const chatId = ctx.chat.id;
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
    pending.set(id, { chatId, receipt });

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
  const chatId = ctx.chat?.id;
  const id = ctx.match[1];
  const entry = id ? pending.get(id) : undefined;
  if (!id || !entry || chatId === undefined || entry.chatId !== chatId) {
    await ctx.answerCallbackQuery({ text: "This receipt expired. Please send the photo again." });
    return;
  }
  const receiptId = saveReceipt(chatId, entry.receipt);
  pending.delete(id);
  await ctx.answerCallbackQuery({ text: "Saved" });
  await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() });
  await ctx.reply(`Saved as receipt #${receiptId}.`);
});

bot.callbackQuery(/^discard:(.+)$/, async (ctx) => {
  const chatId = ctx.chat?.id;
  const id = ctx.match[1];
  const entry = id ? pending.get(id) : undefined;
  if (id && entry && entry.chatId === chatId) pending.delete(id);
  await ctx.answerCallbackQuery({ text: "Discarded" });
  await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() });
});

bot.callbackQuery(/^fix:(.+)$/, async (ctx) => {
  const chatId = ctx.chat?.id;
  const proposalId = ctx.match[1];
  const proposal =
    chatId === undefined || proposalId === undefined
      ? undefined
      : takeProposal(proposalId, chatId);

  await ctx.answerCallbackQuery();
  await ctx.editMessageReplyMarkup();

  if (chatId === undefined || !proposal) {
    await ctx.reply("That change expired. Ask me again if you still want it.");
    return;
  }

  try {
    const ok = updateItem(chatId, proposal.itemId, proposal.newName, proposal.newCategory);
    await ctx.reply(ok ? "Done. The item is updated." : "I couldn't find that item anymore.");
  } catch (err) {
    console.error(err);
    await ctx.reply("Sorry, I couldn't apply that change.");
  }
});

bot.callbackQuery(/^nofix:(.+)$/, async (ctx) => {
  const chatId = ctx.chat?.id;
  const proposalId = ctx.match[1];
  if (chatId !== undefined && proposalId !== undefined) takeProposal(proposalId, chatId);

  await ctx.answerCallbackQuery();
  await ctx.editMessageReplyMarkup();
  await ctx.reply("Okay, no change made.");
});

bot.command("new", async (ctx) => {
  forget(ctx.chat.id);
  await ctx.reply("Okay, starting a fresh conversation.");
});

bot.command("whoami", async (ctx) => {
  await ctx.reply(`Your chat id is ${ctx.chat.id}`);
});

bot.on("message:text", async (ctx) => {
  const chatId = ctx.chat.id;
  const question = ctx.message.text;

  await ctx.replyWithChatAction("typing");

  try {
    const proposals: FixProposal[] = [];
    const history = getHistory(chatId);
    const answer = await askGroceries(question, {
      chatId,
      history,
      onProposal: (p) => {
        proposals.push(p);
      },
    });
    remember(chatId, question, answer);
    await ctx.reply(answer);

    for (const p of proposals) {
      const item = getItem(chatId, p.itemId);
      if (!item) continue;

      const id = storeProposal(chatId, p);
      const keyboard = new InlineKeyboard()
        .text("Confirm", `fix:${id}`)
        .text("Cancel", `nofix:${id}`);

      await ctx.reply(
        `Change this item?\n` +
        `${item.store}, ${item.date}, $${(item.line_total_cents / 100).toFixed(2)}\n` +
        `"${item.name}" (${categoryLabel(item.category)}) → "${p.newName}" (${categoryLabel(p.newCategory)})`,
        { reply_markup: keyboard },
      );
    }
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