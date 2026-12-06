import Anthropic from "@anthropic-ai/sdk";
import { runReadOnlyQuery } from "./query.js";
import { DB_DOC } from "./db-doc.js";

const client = new Anthropic();
const MAX_TURNS = 6;

const tools: Anthropic.Tool[] = [
  {
    name: "run_sql",
    description:
      "Run a read-only SQLite SELECT query on the user's grocery receipts database and return up to 50 rows as JSON. If the query returns an error, read the error, fix the query, and try again.",
    input_schema: {
      type: "object",
      properties: {
        sql: { type: "string", description: "A single SQLite SELECT statement." },
      },
      required: ["sql"],
    },
  },
];

function systemPrompt(): string {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  return `You answer questions about the user's grocery spending using the run_sql tool.
Today's date is ${today} (America/Los_Angeles).

${DB_DOC}

How to answer:
- Always query the database. Never guess numbers.
- Report money in dollars with two decimals.
- Keep answers short and plain. If the data is thin or the matching may be imperfect, say so.
- If the question is not about the user's groceries, or the data cannot answer it, say that briefly.

- Earlier messages in this conversation are context only, so you can understand follow-ups like "and Walmart?". Never 
reuse a number from an earlier answer as if it were current. Re-query the database for any figure you report. 
The one exception is arithmetic on a number the user points to (for example "take 15% off that"), where 
you can use the earlier number directly.
`;


}

export async function askGroceries(
  question: string,
  history: Anthropic.MessageParam[] = [],
): Promise<string> {

 const messages: Anthropic.MessageParam[] = [
  ...history,
  { role: "user", content: question },
];

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await client.messages.create({
      model: "claude-sonnet-5-5",
      max_tokens: 1024,
      system: systemPrompt(),
      tools,
      messages,
    });

    if (response.stop_reason !== "tool_use") {
      const text = response.content
        .flatMap((b) => (b.type === "text" ? [b.text] : []))
        .join("\n")
        .trim();
      return text || "I couldn't come up with an answer.";
    }

    messages.push({ role: "assistant", content: response.content });

    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      const sql = (block.input as { sql?: unknown }).sql;
      console.log(`[turn ${turn}] SQL:`, sql);
      try {
        if (typeof sql !== "string") throw new Error("sql must be a string");
        const result = runReadOnlyQuery(sql);
        results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(result) });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.log(`[turn ${turn}] SQL error:`, message);
        results.push({ type: "tool_result", tool_use_id: block.id, is_error: true, content: message });
      }
    }
    messages.push({ role: "user", content: results });
  }

  return "That took too many steps. Try a simpler question.";
}