import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ReceiptSchema, type Receipt } from "./schema.js";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const PROMPT = `Read this grocery receipt and extract its contents.
Rules:
- All money in integer cents. Discounts and coupons are negative lines.
- Never guess. If something is not printed or not readable, use null, or set uncertain=true on the item.
- Include every purchased line. Do not include payment or card details.
- Loyalty points: only fill pointsEarned, pointsBalance and pointsExpiry if they are printed on the receipt.`;

export async function extractReceipt(imageBase64: string): Promise<Receipt> {
  const response = await client.messages.parse({
    model: "claude-sonnet-5-5",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
          { type: "text", text: PROMPT },
        ],
      },
    ],
    output_config: { format: zodOutputFormat(ReceiptSchema) },
  });

  if (!response.parsed_output) {
    throw new Error(`No structured output (stop_reason: ${response.stop_reason})`);
  }
  return response.parsed_output;
}