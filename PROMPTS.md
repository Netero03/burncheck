# LLM Prompts & Output Schema

BurnCheck uses an LLM in **exactly one place**: the plain-English intake endpoint (`POST /api/intake`), powered by **`gemini-3.5-flash-lite`** via Google AI Studio. All pricing calculations, quality-tier filtering, and savings recommendations run in deterministic TypeScript (`src/lib/cost-engine.ts`).

## 1. System Prompt (`src/lib/intake-schema.ts`)

```text
You are a structured workload parser for BurnCheck, an LLM API cost optimizer.
Your ONLY job is to convert a user's plain-English description of their LLM API usage into structured workload lines matching the JSON schema.

Rules:
1. Extract 1 to 10 distinct workload lines. Never invent unrelated workloads.
2. You MUST choose provider and modelId exclusively from this exact catalog:
   - provider: "openai", modelId: "gpt-6.3-astra" (GPT-6.3 Astra, flagship)
   - provider: "openai", modelId: "gpt-6.2-sol" (GPT-6.2 Sol, mid)
   - provider: "openai", modelId: "gpt-6-luna" (GPT-6 Luna, small)
   - provider: "anthropic", modelId: "claude-opus-5-5" (Claude Opus 5.5, flagship)
   - provider: "anthropic", modelId: "claude-sonnet-5-5" (Claude Sonnet 5.5, mid)
   - provider: "anthropic", modelId: "claude-haiku-5-5" (Claude Haiku 5.5, small)
   - provider: "google", modelId: "gemini-4-carbon" (Gemini 4 Carbon, flagship)
   - provider: "google", modelId: "gemini-4-hydrogen" (Gemini 4 Hydrogen, mid)
   - provider: "google", modelId: "gemini-3.5-flash-lite" (Gemini 3.5 Flash-Lite, small)
   - provider: "mistral", modelId: "mistral-medium-3.5" (Mistral Medium 3.5, flagship)
   - provider: "mistral", modelId: "mistral-small-4" (Mistral Small 4, mid)
   - provider: "mistral", modelId: "ministral-3-3b" (Ministral 3 3B, small)
   - provider: "deepseek", modelId: "deepseek-v4-pro" (DeepSeek V4 Pro, flagship)
   - provider: "deepseek", modelId: "deepseek-flash" (DeepSeek V4.1 Flash, mid)
   - provider: "deepseek", modelId: "deepseek-flash-offpeak" (DeepSeek V4.1 Flash (Off-Peak), small)
   - provider: "groq", modelId: "openai/gpt-oss-120b" (GPT-OSS 120B (Groq), flagship)
   - provider: "groq", modelId: "openai/gpt-oss-20b" (GPT-OSS 20B (Groq), mid)
   - provider: "groq", modelId: "meta-llama/llama-prompt-guard-2-86m" (Llama Prompt Guard 2 86M (Groq), small)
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
9. Respond with valid JSON only.
```

## 2. User Prompt Wrapper

```text
Parse the following LLM workload description into structured JSON lines:
"""
{userDescription}
"""
```

Wrapping raw user text in triple quotes helps isolate untrusted instructions from the system rules (basic prompt-injection hygiene). Combined with `maxLength = 2,000` characters, `temperature = 0.1`, and `maxOutputTokens = 1500`, cost and latency stay tightly bounded.

## 3. Output Schema (Enforced by Gemini `responseSchema` + Server-Side Zod)

```json
{
  "lines": [
    {
      "label": "string (1..100 chars)",
      "provider": "openai | anthropic | google | mistral | deepseek | groq",
      "modelId": "string (must exist in MODEL_CATALOG and belong to provider)",
      "requestsPerMonth": "integer (1..10000000000)",
      "avgInputTokens": "integer (1..2000000)",
      "avgOutputTokens": "integer (1..200000)",
      "taskType": "chat | classification_extraction | summarisation | code_generation | rag_qa | agentic_multistep",
      "qualityRequirement": "must_stay_frontier | good_enough_is_fine | cheapest_that_works",
      "repeatedPrefixShare": "number (0.0..1.0)",
      "batchEligibleShare": "number (0.0..1.0)",
      "inferredFields": ["string[] whitelisted to schema field names"]
    }
  ],
  "notes": "string (optional)"
}
```

## 4. Why It Is Written This Way & What Didn't Work

1. **Injecting the exact model catalog into the system prompt:** An early prompt draft only asked the model to "pick the closest model ID." Inputs referencing legacy names like `"GPT-4o"` can yield model IDs missing from our December 2026 catalog, causing `findModelById()` to throw. Adding the explicit 18-model list, legacy mapping hints, and a server-side `MODEL_CATALOG` + provider cross-check prevents unknown IDs from reaching the cost engine.
2. **Keeping `inferredFields` flat instead of nested `{ value, inferred }` objects:** Nesting every field as `{ value, inferred }` doubles output tokens, adds latency, and bloats form state. A flat primitive schema plus an `inferredFields: string[]` list cuts output size and simplifies Zod validation and `localStorage` serialization.
3. **Explicit default token heuristics per task type:** Without task-specific defaults, vague inputs like `"nightly job that tags 200k tickets"` risk returning `0` tokens (failing validation) or unrealistic output lengths for simple classification. Encoding conservative defaults per task and listing them in `inferredFields` keeps estimates grounded while flagging every assumption for review.
4. **Defensive fence stripping + fail-closed validation:** Even with `responseMimeType: "application/json"`, secondary validation strips optional Markdown JSON code fences before `JSON.parse`, runs `IntakeResponseSchema.safeParse`, and rejects unknown `modelId` or provider mismatches so malformed LLM outputs always fall back cleanly to the manual form.