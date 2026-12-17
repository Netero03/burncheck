import { z } from "zod";
import { MODEL_CATALOG } from "@/data/models";
import { IntakeResponseSchema, WorkloadLine } from "@/types/workload";

export const MAX_INTAKE_DESCRIPTION_LENGTH = 2000;
export const MIN_INTAKE_DESCRIPTION_LENGTH = 10;

export const ALLOWED_INFERRED_FIELDS = new Set<string>([
  "label",
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchEligibleShare",
]);

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(
      MIN_INTAKE_DESCRIPTION_LENGTH,
      `Please enter at least ${MIN_INTAKE_DESCRIPTION_LENGTH} characters describing your workload.`
    )
    .max(
      MAX_INTAKE_DESCRIPTION_LENGTH,
      `Please keep your description under ${MAX_INTAKE_DESCRIPTION_LENGTH} characters.`
    ),
});

const MODEL_LIST_FOR_PROMPT = MODEL_CATALOG.map(
  (m) => `- provider: "${m.provider}", modelId: "${m.id}" (${m.name}, ${m.sizeClass})`
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload parser for BurnCheck, an LLM API cost optimizer.
Your ONLY job is to convert a user's plain-English description of their LLM API usage into structured workload lines matching the JSON schema.

Rules:
1. Extract 1 to 10 distinct workload lines. Never invent unrelated workloads.
2. You MUST choose provider and modelId exclusively from this exact catalog:
${MODEL_LIST_FOR_PROMPT}
3. If the user references legacy or generic names, map them to the closest equivalent in our catalog and mark "modelId" in inferredFields:
   - "GPT-4", "GPT-4o", "GPT-5", "GPT-4-class" -> openai / gpt-6.3-astra
   - "GPT-4o-mini", "GPT-3.5" -> openai / gpt-6-luna
   - "Claude Opus", "Claude 3.5/4 Opus" -> anthropic / claude-opus-5-5
   - "Claude Sonnet", "Claude 3.5/4 Sonnet" -> anthropic / claude-sonnet-5-5
   - "Claude Haiku" -> anthropic / claude-haiku-5-5
   - "Gemini Pro", "Gemini Ultra" -> google / gemini-4-carbon
   - "Gemini Flash" -> google / gemini-4-hydrogen
   - "Llama", "open-weight" (without host specified) -> groq / openai/gpt-oss-120b
   - If no model is mentioned at all, default to openai / gpt-6.3-astra and mark both "provider" and "modelId" in inferredFields.
4. Choose taskType from: "chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multistep".
5. Choose qualityRequirement from: "must_stay_frontier", "good_enough_is_fine", "cheapest_that_works".
   - Use "cheapest_that_works" only when the user signals simple/bulk/low-stakes tagging or explicitly asks for cheapest.
   - Use "must_stay_frontier" only when the user insists on maximum quality or frontier models.
   - Otherwise default to "good_enough_is_fine" and include "qualityRequirement" in inferredFields.
6. Reasonable conservative defaults when omitted (MUST add each defaulted field to inferredFields):
   - requestsPerMonth: 10000
   - avgInputTokens: 1200 for chat/rag_qa, 500 for classification_extraction, 2500 for summarisation, 1800 for code_generation/agentic_multistep
   - avgOutputTokens: 350 for chat/rag_qa, 60 for classification_extraction, 300 for summarisation, 600 for code_generation/agentic_multistep
   - repeatedPrefixShare: 0.65 if user mentions "long system prompt", "shared context", or "cached instructions"; otherwise 0.2
   - batchEligibleShare: 0.9 if user mentions "nightly", "batch", "offline", "async", or "cron"; otherwise 0.0
7. Do NOT calculate prices, savings, or recommendations. Do NOT invent fields outside the schema.
8. Include a short "notes" string listing key assumptions made, or empty string if none.
9. Respond with valid JSON only.`;

export function buildIntakeUserPrompt(description: string): string {
  return `Parse the following LLM workload description into structured JSON lines:\n"""\n${description.trim()}\n"""`;
}

/** Strips optional markdown code fences if a model wraps its JSON response. */
export function extractJsonFromText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

export type IntakeParseResult =
  | { ok: true; lines: WorkloadLine[]; notes?: string }
  | {
      ok: false;
      reason: "invalid_json" | "schema_error" | "invalid_model";
      message: string;
    };

/**
 * Strictly parses raw LLM text into validated WorkloadLine objects.
 * Verifies JSON syntax, Zod schema constraints, catalog membership, and provider/model pairing.
 */
export function parseAndValidateIntakeOutput(
  rawText: string,
  idPrefix: string = "intake"
): IntakeParseResult {
  if (!rawText || !rawText.trim()) {
    return {
      ok: false,
      reason: "invalid_json",
      message: "The parser returned an empty response. Please use the manual form below.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonFromText(rawText));
  } catch {
    return {
      ok: false,
      reason: "invalid_json",
      message: "The parser returned malformed JSON. Please enter your workload manually below.",
    };
  }

  const schemaResult = IntakeResponseSchema.safeParse(parsedJson);
  if (!schemaResult.success) {
    return {
      ok: false,
      reason: "schema_error",
      message: "The parsed workload did not match our required format. Please use the manual form below.",
    };
  }

  const validatedLines: WorkloadLine[] = [];
  const timestamp = Date.now();

  for (let i = 0; i < schemaResult.data.lines.length; i += 1) {
    const candidate = schemaResult.data.lines[i];
    const catalogModel = MODEL_CATALOG.find((m) => m.id === candidate.modelId);

    if (!catalogModel) {
      return {
        ok: false,
        reason: "invalid_model",
        message: `Parser returned an unrecognized model ("${candidate.modelId}"). Falling back to manual entry.`,
      };
    }

    if (catalogModel.provider !== candidate.provider) {
      return {
        ok: false,
        reason: "invalid_model",
        message: `Parser mismatched provider "${candidate.provider}" with model "${candidate.modelId}". Falling back to manual entry.`,
      };
    }

    const sanitizedInferred = Array.from(
      new Set(candidate.inferredFields.filter((f) => ALLOWED_INFERRED_FIELDS.has(f)))
    );

    validatedLines.push({
      ...candidate,
      id: `${idPrefix}-${timestamp}-${i}`,
      inferredFields: sanitizedInferred,
    });
  }

  return {
    ok: true,
    lines: validatedLines,
    notes: schemaResult.data.notes?.trim() || undefined,
  };
}