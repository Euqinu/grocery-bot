import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ReceiptSchema, type Receipt } from "./schema.js";
import type { Problem } from "./validate.js";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const PROMPT = `Read this grocery receipt and extract its contents.
Rules:
- All money in integer cents. Discounts and coupons are negative lines.
- Never guess. If something is not printed or not readable, use null, or set uncertain=true on the item.
- Include every purchased line. Do not include payment or card details.
- Loyalty points: only fill pointsEarned, pointsBalance and pointsExpiry if they are printed on the receipt.`;

function imageBlock(imageBase64: string): Anthropic.ImageBlockParam {
  return {
    type: "image",
    source: { type: "base64", media_type: "image/jpeg", data: imageBase64 },
  };
}

async function callModel(content: Anthropic.ContentBlockParam[]): Promise<Receipt> {
  const response = await client.messages.parse({
    model: "claude-sonnet-5-5",
    max_tokens: 4096,
    messages: [{ role: "user", content }],
    output_config: { format: zodOutputFormat(ReceiptSchema) },
  });
  if (!response.parsed_output) {
    throw new Error(`No structured output (stop_reason: ${response.stop_reason})`);
  }
  return response.parsed_output;
}

export function extractReceipt(imageBase64: string): Promise<Receipt> {
  return callModel([imageBlock(imageBase64), { type: "text", text: PROMPT }]);
}

export function reverifyReceipt(
  imageBase64: string,
  previous: Receipt,
  problems: Problem[],
): Promise<Receipt> {
  const text = `${PROMPT}

Your previous reading of this receipt was:
${JSON.stringify(previous)}

An automatic arithmetic check found these problems:
${problems.map((p) => `- ${p.message}`).join("\n")}

Look at the image again, carefully. Find which line or number was misread, missed, or duplicated, and return a corrected reading.
Important:
- Only change a value if the image actually shows something different. Never adjust a price just to make the totals add up.
- If the receipt itself does not add up (for example a fee, deposit, or rounding that is not itemized), keep the values as printed and explain it in notes.`;
  return callModel([imageBlock(imageBase64), { type: "text", text }]);
}