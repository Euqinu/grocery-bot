import { randomUUID } from "node:crypto";

export type FixProposal = {
  itemId: number;
  newName: string;
  newCategory: string;
};

type StoredProposal = FixProposal & { chatId: number; createdAt: number };

const TTL_MS = 10 * 60 * 1000; // a proposal expires after 10 minutes
const proposals = new Map<string, StoredProposal>();

export function storeProposal(chatId: number, proposal: FixProposal): string {
  const id = randomUUID();
  proposals.set(id, { ...proposal, chatId, createdAt: Date.now() });
  return id;
}

export function takeProposal(id: string, chatId: number): FixProposal | undefined {
  const stored = proposals.get(id);
  if (!stored) return undefined;
  if (stored.chatId !== chatId) return undefined; // only the chat that got the buttons can use them

  proposals.delete(id); // one-time use
  if (Date.now() - stored.createdAt > TTL_MS) return undefined;

  const { itemId, newName, newCategory } = stored;
  return { itemId, newName, newCategory };
}