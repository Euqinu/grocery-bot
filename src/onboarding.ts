export const awaitingName = new Set<number>();

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)] as T;
}

const ASK_LINES = [
  "Hi! I'm your grocery sidekick, but I'm currently nameless, which is awkward at parties. What should I be called?",
  "Quick favor before we start: I need a name. Something short and catchy. What'll it be?",
  "I'll track your groceries, but I don't have a name yet, and that feels rude. What would you like to call me?",
  "New bot, who dis? Give me a name (up to 20 characters) and I'll answer to it.",
];

const THANKS_LINES: ((name: string) => string)[] = [
  (n) => `${n}! I love it, and I'll pretend I picked it myself. Send me a receipt photo, or ask about your spending.`,
  (n) => `Done. From now on I answer to ${n}. Ready for receipts or questions whenever you are.`,
  (n) => `${n}, huh? Bold choice, and I'm into it. Send a receipt photo or ask me anything about your groceries.`,
];

export const askLine = (): string => pick(ASK_LINES);
export const thanksLine = (name: string): string => pick(THANKS_LINES)(name);