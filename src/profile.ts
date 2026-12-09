import { getDb, userExists } from "./userdb.js";

export const DEFAULT_BOT_NAME = "Grocery Buddy";
const MAX_NAME_LENGTH = 20;

export function getBotName(chatId: number): string | null {
  if (!userExists(chatId)) return null; // don't create a file just to look
  const row = getDb(chatId)
    .prepare("SELECT bot_name FROM profile WHERE id = 1")
    .get() as { bot_name: string | null } | undefined;
  return row?.bot_name ?? null;
}

export function cleanBotName(input: string): string | null {
  const cleaned = Array.from(
    input
      .replace(/[\u0000-\u001f\u007f]/g, " ") // control characters and line breaks
      .replace(/\s+/g, " ")
      .trim(),
  )
    .slice(0, MAX_NAME_LENGTH)
    .join("")
    .trim();
  return cleaned || null;
}

export function setBotName(chatId: number, name: string): string | null {
  const cleaned = cleanBotName(name);
  if (!cleaned) return null;

  getDb(chatId)
    .prepare(
      `INSERT INTO profile (id, bot_name) VALUES (1, ?)
       ON CONFLICT(id) DO UPDATE SET bot_name = excluded.bot_name`,
    )
    .run(cleaned);
  return cleaned;
}