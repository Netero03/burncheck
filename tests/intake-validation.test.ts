import { describe, expect, it } from "vitest";
import { parseAndValidateIntakeOutput } from "@/lib/intake-schema";

describe("intake-validation", () => {
  it("1. accepts valid multi-line LLM JSON (even wrapped in markdown fences)", () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "label": "Support Bot",
          "provider": "openai",
          "modelId": "gpt-6.3-astra",
          "requestsPerMonth": 40000,
          "avgInputTokens": 1200,
          "avgOutputTokens": 350,
          "taskType": "chat",
          "qualityRequirement": "good_enough_is_fine",
          "repeatedPrefixShare": 0.65,
          "batchEligibleShare": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens", "qualityRequirement"]
        },
        {
          "label": "Nightly Ticket Tagger",
          "provider": "openai",
          "modelId": "gpt-6.3-astra",
          "requestsPerMonth": 200000,
          "avgInputTokens": 500,
          "avgOutputTokens": 60,
          "taskType": "classification_extraction",
          "qualityRequirement": "cheapest_that_works",
          "repeatedPrefixShare": 0.2,
          "batchEligibleShare": 0.9,
          "inferredFields": ["provider", "modelId", "avgInputTokens", "avgOutputTokens"]
        }
      ],
      "notes": "Mapped GPT-4-class to GPT-6.3 Astra."
    }
    \`\`\``;

    const result = parseAndValidateIntakeOutput(raw, "test");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].id).toMatch(/^test-/);
    expect(result.lines[0].inferredFields).toContain("avgInputTokens");
    expect(result.lines[1].batchEligibleShare).toBe(0.9);
    expect(result.notes).toBe("Mapped GPT-4-class to GPT-6.3 Astra.");
  });

  it("2. rejects empty or malformed JSON responses for clean fallback", () => {
    const emptyRes = parseAndValidateIntakeOutput("   ");
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.reason).toBe("invalid_json");

    const brokenRes = parseAndValidateIntakeOutput('{"lines": [{"label": "cut off');
    expect(brokenRes.ok).toBe(false);
    if (!brokenRes.ok) expect(brokenRes.reason).toBe("invalid_json");
  });

  it("3. rejects payloads violating Zod schema constraints (negative volume, invalid task, empty lines)", () => {
    const invalidTask = JSON.stringify({
      lines: [
        {
          label: "Bad Task",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: -500,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "magic_writing",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixShare: 1.5,
          batchEligibleShare: 0,
          inferredFields: [],
        },
      ],
    });

    const result = parseAndValidateIntakeOutput(invalidTask);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("schema_error");

    const emptyLines = parseAndValidateIntakeOutput(JSON.stringify({ lines: [] }));
    expect(emptyLines.ok).toBe(false);
    if (!emptyLines.ok) expect(emptyLines.reason).toBe("schema_error");
  });

  it("4. rejects hallucinated model IDs and provider/model mismatches", () => {
    const hallucinated = JSON.stringify({
      lines: [
        {
          label: "Unknown Model",
          provider: "openai",
          modelId: "gpt-4o-legacy-999",
          requestsPerMonth: 10000,
          avgInputTokens: 800,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixShare: 0.2,
          batchEligibleShare: 0,
          inferredFields: [],
        },
      ],
    });
    const res1 = parseAndValidateIntakeOutput(hallucinated);
    expect(res1.ok).toBe(false);
    if (!res1.ok) expect(res1.reason).toBe("invalid_model");

    const mismatched = JSON.stringify({
      lines: [
        {
          label: "Wrong Provider",
          provider: "anthropic",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 10000,
          avgInputTokens: 800,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixShare: 0.2,
          batchEligibleShare: 0,
          inferredFields: [],
        },
      ],
    });
    const res2 = parseAndValidateIntakeOutput(mismatched);
    expect(res2.ok).toBe(false);
    if (!res2.ok) expect(res2.reason).toBe("invalid_model");
  });

  it("5. deduplicates and strips unrecognized keys from inferredFields", () => {
    const raw = JSON.stringify({
      lines: [
        {
          label: "Clean Inferred",
          provider: "google",
          modelId: "gemini-4-hydrogen",
          requestsPerMonth: 25000,
          avgInputTokens: 1500,
          avgOutputTokens: 300,
          taskType: "rag_qa",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixShare: 0.4,
          batchEligibleShare: 0,
          inferredFields: [
            "avgInputTokens",
            "avgInputTokens",
            "nonExistentField",
            "totalCostUsd",
          ],
        },
      ],
    });

    const result = parseAndValidateIntakeOutput(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.lines[0].inferredFields).toEqual(["avgInputTokens"]);
  });
});