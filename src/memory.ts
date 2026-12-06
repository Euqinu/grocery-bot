import type Anthropic from "@anthropic-ai/sdk";

const MAX_EXCHANGES = 3;
const IDLE_MS = 30 * 60 * 1000; // 30 minutes

type Exchange = { question: string; answer: string };
type Conversation = { exchanges: Exchange[]; lastActive: number };

const conversations = new Map<number, Conversation>();

export function getHistory(chatId: number): Anthropic.MessageParam[] {
  const convo = conversations.get(chatId);
  if (!convo) return [];

  // Idle too long: treat it as a new topic
  if (Date.now() - convo.lastActive > IDLE_MS) {
    conversations.delete(chatId);
    return [];
  }

  return convo.exchanges.flatMap((e) => [
    { role: "user" as const, content: e.question },
    { role: "assistant" as const, content: e.answer },
  ]);
}

export function remember(chatId: number, question: string, answer: string): void {
  const convo = conversations.get(chatId) ?? { exchanges: [], lastActive: Date.now() };
  convo.exchanges.push({ question, answer });
  convo.exchanges = convo.exchanges.slice(-MAX_EXCHANGES); // keep only the last 3
  convo.lastActive = Date.now();
  conversations.set(chatId, convo);
}

export function forget(chatId: number): void {
  conversations.delete(chatId);
}