import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { MODEL_CATALOG } from "@/data/models";
import {
  INTAKE_SYSTEM_PROMPT,
  IntakeRequestSchema,
  buildIntakeUserPrompt,
  parseAndValidateIntakeOutput,
} from "@/lib/intake-schema";
import {
  INTAKE_WORST_CASE_RESERVE_USD,
  checkIpRateLimit,
  getHashedClientIp,
  getUtcDateKey,
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
} from "@/lib/rate-limit";

//export const runtime = "nodejs";

const INTAKE_MODEL_ID = "gemini-3.5-flash-lite";
const INTAKE_TIMEOUT_MS = 10_000;

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          provider: {
            type: Type.STRING,
            enum: ["openai", "anthropic", "google", "mistral", "deepseek", "groq"],
          },
          modelId: { type: Type.STRING },
          requestsPerMonth: { type: Type.INTEGER },
          avgInputTokens: { type: Type.INTEGER },
          avgOutputTokens: { type: Type.INTEGER },
          taskType: {
            type: Type.STRING,
            enum: [
              "chat",
              "classification_extraction",
              "summarisation",
              "code_generation",
              "rag_qa",
              "agentic_multistep",
            ],
          },
          qualityRequirement: {
            type: Type.STRING,
            enum: ["must_stay_frontier", "good_enough_is_fine", "cheapest_that_works"],
          },
          repeatedPrefixShare: { type: Type.NUMBER },
          batchEligibleShare: { type: Type.NUMBER },
          inferredFields: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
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
          "inferredFields",
        ],
      },
    },
    notes: { type: Type.STRING },
  },
  required: ["lines"],
};

function computeGeminiCallCostUsd(inputTokens: number, outputTokens: number): number {
  const spec = MODEL_CATALOG.find((m) => m.id === INTAKE_MODEL_ID);
  const inRate = spec?.inputPricePer1M ?? 0.3;
  const outRate = spec?.outputPricePer1M ?? 2.5;
  return (inputTokens / 1_000_000) * inRate + (outputTokens / 1_000_000) * outRate;
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        code: "ai_disabled",
        message:
          "Plain-English AI intake is currently disabled. Fill out the manual workload form below to calculate your savings.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "invalid_request",
        message: "Invalid JSON request body. Please use the manual form below.",
      },
      { status: 400 }
    );
  }

  const reqValidation = IntakeRequestSchema.safeParse(body);
  if (!reqValidation.success) {
    const firstError = reqValidation.error.issues[0]?.message || "Invalid description.";
    return NextResponse.json(
      { ok: false, code: "validation_error", message: firstError },
      { status: 400 }
    );
  }

  // 1. Per-IP rate limit check (10 requests / hour / hashed IP)
  const ipHash = getHashedClientIp(req);
  const rateCheck = await checkIpRateLimit(ipHash);
  if (!rateCheck.allowed) {
    const isUnavailable = rateCheck.reason === "guard_unavailable";
    return NextResponse.json(
      {
        ok: false,
        code: rateCheck.reason,
        message: isUnavailable
          ? "Intake rate limiting is temporarily unavailable. Please use the manual form below."
          : "You've reached the hourly limit for AI intake (10 parses/hour). Please fill out the manual form below.",
      },
      { status: isUnavailable ? 503 : 429 }
    );
  }

  // 2. Hard daily spend cap check ($5/day ceiling, reserved BEFORE LLM call)
  const usageDate = getUtcDateKey();
  const budgetCheck = await reserveDailyLlmBudget(
    usageDate,
    INTAKE_WORST_CASE_RESERVE_USD
  );
  if (!budgetCheck.allowed) {
    const isUnavailable = budgetCheck.reason === "guard_unavailable";
    return NextResponse.json(
      {
        ok: false,
        code: budgetCheck.reason,
        message: isUnavailable
          ? "AI intake is temporarily unavailable to protect usage limits. Please use the manual form below."
          : "Today's free AI intake budget ($5/day cap) has been reached. Resets at 00:00 UTC — please use the manual form below.",
      },
      { status: isUnavailable ? 503 : 429 }
    );
  }

  // 3. Call Gemini with strict JSON schema + 10s timeout
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const ai = new GoogleGenAI({ apiKey });

    const geminiPromise = ai.models.generateContent({
      model: INTAKE_MODEL_ID,
      contents: buildIntakeUserPrompt(reqValidation.data.description),
      config: {
        systemInstruction: INTAKE_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        temperature: 0.1,
        maxOutputTokens: 1500,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("INTAKE_TIMEOUT"));
      }, INTAKE_TIMEOUT_MS);
    });

    const response = await Promise.race([geminiPromise, timeoutPromise]);

    // Reconcile worst-case reservation down to actual token cost
    const promptTokens = response.usageMetadata?.promptTokenCount ?? 0;
    const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0;
    if (promptTokens > 0 || outputTokens > 0) {
      const actualUsd = computeGeminiCallCostUsd(promptTokens, outputTokens);
      await reconcileDailyLlmBudget(
        usageDate,
        INTAKE_WORST_CASE_RESERVE_USD,
        actualUsd
      );
    }

    const parsed = parseAndValidateIntakeOutput(response.text ?? "");
    if (!parsed.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: parsed.reason,
          message: parsed.message,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      lines: parsed.lines,
      notes: parsed.notes,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.message === "INTAKE_TIMEOUT";
    if (!isTimeout) {
      console.error("[api/intake] LLM call failed:", err);
    }
    // Note: intentionally do not refund reservation on timeout/unknown failure
    // so provider-side billed retries can never bypass the $5/day ceiling.
    return NextResponse.json(
      {
        ok: false,
        code: isTimeout ? "timeout" : "llm_error",
        message: isTimeout
          ? "AI parsing took too long and timed out. Please enter your workload manually below."
          : "We couldn't parse your description right now. Please enter your workload manually below.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}