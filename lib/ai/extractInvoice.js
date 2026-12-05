import OpenAI from 'openai';
import { InvoiceExtractionSchema } from '@/lib/validations/invoice';
import { calculateEstimatedAiCostUsd, getAiModelConfig } from '@/lib/ai/cost';

const SYSTEM_PROMPT = `You are ServePilot AI's invoice extraction engine for restaurant back-office automation.
Extract structured invoice header and line items from the provided document.

STRICT RULES:
1. NEVER invent, guess, or hallucinate unreadable or missing values. Return null for any unknown field.
2. Preserve the original product descriptions verbatim from the invoice.
3. Return extraction confidence (0.0 to 1.0) for each line item.
4. List any unreadable or ambiguous field names in "unreadable_fields".
5. Format invoice_date as YYYY-MM-DD when readable, otherwise null.
6. Return ONLY valid JSON matching this exact schema:
{
  "supplier_name": string | null,
  "supplier_gstin": string | null,
  "invoice_number": string | null,
  "invoice_date": string | null,
  "currency": string | null,
  "subtotal": number | null,
  "tax_total": number | null,
  "grand_total": number | null,
  "unreadable_fields": string[],
  "line_items": [
    {
      "description": string,
      "quantity": number | null,
      "unit": string | null,
      "unit_price": number | null,
      "tax_rate": number | null,
      "line_total": number | null,
      "hsn_code": string | null,
      "confidence": number | null
    }
  ]
}`;

/**
 * Server-side AI invoice extraction using OpenAI multimodal model.
 * @param {object} params
 * @param {string|null} [params.extractedText] - Text extracted from PDF via PDF.js
 * @param {string|null} [params.imageDataUrl] - Base64 data URL for image or rendered PDF page
 * @param {string} [params.fileName]
 */
export async function extractInvoiceWithAI({ extractedText, imageDataUrl, fileName }) {
  if (typeof window !== 'undefined') {
    throw new Error('extractInvoiceWithAI must only run on the server.');
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured on the server.');
  }

  if (!extractedText && !imageDataUrl) {
    throw new Error('No document text or image provided for AI extraction.');
  }

  const config = getAiModelConfig();
  const openai = new OpenAI({ apiKey });
  const startedAt = Date.now();

  const userContent = [];
  if (extractedText && extractedText.trim().length > 0) {
    userContent.push({
      type: 'text',
      text: `Invoice filename: ${fileName || 'invoice'}\n\nExtracted PDF text:\n${extractedText.slice(0, 15000)}`,
    });
  } else {
    userContent.push({
      type: 'text',
      text: `Extract all invoice header fields and line items from this invoice image (${fileName || 'invoice'}).`,
    });
  }

  if (imageDataUrl) {
    userContent.push({
      type: 'image_url',
      image_url: {
        url: imageDataUrl,
        detail: 'high',
      },
    });
  }

  const completion = await openai.chat.completions.create({
    model: config.model,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
  });

  const durationMs = Date.now() - startedAt;
  const rawContent = completion.choices?.[0]?.message?.content;
  if (!rawContent) {
    throw new Error('AI model returned an empty response.');
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawContent);
  } catch {
    throw new Error('AI model returned invalid JSON.');
  }

  const validated = InvoiceExtractionSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      `AI extraction failed schema validation: ${validated.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    );
  }

  const inputTokens = completion.usage?.prompt_tokens ?? 0;
  const outputTokens = completion.usage?.completion_tokens ?? 0;
  const estimatedCostUsd = calculateEstimatedAiCostUsd(inputTokens, outputTokens, config);

  return {
    data: validated.data,
    usage: {
      model: config.model,
      inputTokens,
      outputTokens,
      durationMs,
      estimatedCostUsd,
    },
  };
}
