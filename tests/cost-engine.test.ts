import { describe, expect, it } from "vitest";
import {
  calculateLineCost,
  calculateListMonthlyCost,
  calculateWorkloadReport,
  findModelById,
} from "@/lib/cost-engine";
import { WorkloadLine } from "@/types/workload";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "Test workload",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    repeatedPrefixShare: 0,
    batchEligibleShare: 0,
    inferredFields: [],
    ...overrides,
  };
}

describe("cost-engine", () => {
  it("1. computes baseline monthly cost from published per-token rates", () => {
    const astra = findModelById("gpt-6.3-astra"); // $8 in / $40 out per 1M
    const cost = calculateListMonthlyCost(astra, 100_000, 1_000, 500);
    // 100M * $8 + 50M * $40 = $800 + $2,000 = $2,800
    expect(cost).toBeCloseTo(2800, 4);
  });

  it("2. respects quality tiers during model downgrade", () => {
    // must_stay_frontier on chat must stay Tier 1
    const frontier = calculateLineCost(
      makeLine({ taskType: "chat", qualityRequirement: "must_stay_frontier" })
    );
    expect(frontier.recommendedModel.tiersByTask.chat).toBe(1);
    expect(frontier.breakdown.afterDowngradeCost).toBeCloseTo(1400, 4);
    expect(frontier.routingShareApplied).toBe(0);

    // good_enough_is_fine on code_generation allows Tier 2 (gpt-oss-120b: $0.33 / $0.71)
    const mid = calculateLineCost(
      makeLine({
        taskType: "code_generation",
        qualityRequirement: "good_enough_is_fine",
      })
    );
    expect(mid.recommendedModel.id).toBe("openai/gpt-oss-120b");
    expect(mid.breakdown.afterDowngradeCost).toBeCloseTo(68.5, 4);
  });

  it("recommends a quality-eligible model when the current model misses the requirement", () => {
    const result = calculateLineCost(
      makeLine({
        modelId: "gpt-6-luna",
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0,
      })
    );

    expect(result.recommendedModel.tiersByTask.chat).toBe(1);
    expect(result.currentModelMeetsQualityRequirement).toBe(false);
    expect(result.breakdown.afterDowngradeCost).toBeGreaterThan(
      result.breakdown.baselineCost
    );
    expect(result.breakdown.downgradeSavings).toBeLessThan(0);
    expect(result.reason).toContain("below your selected quality requirement");

    const report = calculateWorkloadReport([
      makeLine({
        modelId: "gpt-6-luna",
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0,
      }),
    ]);
    expect(report.totalMonthlySavings).toBeLessThan(0);
    expect(report.savingsBand).toBe("moderate");
  });

  it("3. restricts Prompt Guard 86M classifier strictly to classification_extraction", () => {
    const chatResult = calculateLineCost(
      makeLine({ taskType: "chat", qualityRequirement: "cheapest_that_works" })
    );
    expect(chatResult.recommendedModel.id).not.toBe(
      "meta-llama/llama-prompt-guard-2-86m"
    );
    expect(
      chatResult.topThreeModels.some(
        (m) => m.modelId === "meta-llama/llama-prompt-guard-2-86m"
      )
    ).toBe(false);
    expect(chatResult.recommendedModel.id).toBe("ministral-3-3b");

    const classResult = calculateLineCost(
      makeLine({
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
      })
    );
    expect(classResult.recommendedModel.id).toBe(
      "meta-llama/llama-prompt-guard-2-86m"
    );
  });

  it("4. accounts for Anthropic 1.25x cache write surcharge and skips cold low-volume traffic", () => {
    const warm = calculateLineCost(
      makeLine({
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.8,
        requestsPerMonth: 100_000,
      })
    );
    // Blended cached rate = 0.10 * 5.00 + 0.90 * 0.20 = $0.68/1M
    // Effective input = 0.20 * 4.00 + 0.80 * 0.68 = $1.344/1M
    // After caching = 100 * 1.344 + 50 * 20 = $1,134.40 (saves $265.60 from $1,400)
    expect(warm.breakdown.afterCachingCost).toBeCloseTo(1134.4, 4);
    expect(warm.breakdown.cachingSavings).toBeCloseTo(265.6, 4);

    const cold = calculateLineCost(
      makeLine({
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.8,
        requestsPerMonth: 50,
      })
    );
    expect(cold.effectiveCacheHitRateApplied).toBe(0);
    expect(cold.breakdown.cachingSavings).toBe(0);
  });

  it("5. never double-counts levers and computes caching on recommended model, not old model", () => {
    const result = calculateLineCost(
      makeLine({
        modelId: "gpt-6.3-astra",
        taskType: "code_generation",
        qualityRequirement: "good_enough_is_fine",
        requestsPerMonth: 100_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        repeatedPrefixShare: 0.7,
        batchEligibleShare: 0.5,
      })
    );

    const b = result.breakdown;
    // Caching must be computed on gpt-oss-120b ($0.33/1M), NOT Astra ($8.00/1M)
    expect(b.cachingSavings).toBeCloseTo(20.79, 2);
    expect(b.cachingSavings).toBeLessThan(100);

    // Batch applies to post-caching spend ($80.71 * 0.25 = $20.1775)
    expect(b.batchSavings).toBeCloseTo(20.1775, 3);

    // Exact telescoping sum proves zero double-counting
    const summedSavings =
      b.downgradeSavings +
      b.cachingSavings +
      b.batchSavings +
      b.routingSavings +
      b.committedCapacitySavings;

    expect(summedSavings).toBeCloseTo(b.baselineCost - b.finalCost, 6);
    expect(summedSavings).toBeCloseTo(b.totalSavings, 6);
    expect(b.finalCost).toBeGreaterThan(0);
  });

  it("6. yields $0 cache and $0 batch savings for providers without those discounts (Mistral)", () => {
    const result = calculateLineCost(
      makeLine({
        provider: "mistral",
        modelId: "ministral-3-3b",
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.9,
        batchEligibleShare: 1.0,
      })
    );

    expect(result.breakdown.downgradeSavings).toBe(0);
    expect(result.breakdown.cachingSavings).toBe(0);
    expect(result.breakdown.batchSavings).toBe(0);
    expect(result.breakdown.routingSavings).toBe(0);
    expect(result.breakdown.committedCapacitySavings).toBeCloseTo(
      result.breakdown.baselineCost * 0.2,
      4
    );
  });

  it("7. flags already-efficient setups under $50/month honestly", () => {
    const report = calculateWorkloadReport([
      makeLine({
        provider: "mistral",
        modelId: "ministral-3-3b",
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        requestsPerMonth: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
      }),
    ]);

    expect(report.totalBaselineMonthly).toBeCloseTo(0.7, 4);
    expect(report.totalMonthlySavings).toBeCloseTo(0.14, 4);
    expect(report.savingsBand).toBe("low_already_efficient");
  });

  it("8. aggregates multi-line workloads and flags >$1,000/month savings for Meterline CTA", () => {
    const report = calculateWorkloadReport([
      makeLine({
        id: "support-bot",
        label: "Support Bot",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 400,
        taskType: "chat",
      }),
      makeLine({
        id: "ticket-tagger",
        label: "Ticket Tagger",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 200_000,
        avgInputTokens: 500,
        avgOutputTokens: 50,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        batchEligibleShare: 1.0,
      }),
    ]);

    expect(report.savingsBand).toBe("high_meterline_cta");
    expect(report.totalAnnualSavings).toBeCloseTo(
      report.totalMonthlySavings * 12,
      4
    );

    const totalLevers =
      report.leverTotals.downgrade +
      report.leverTotals.caching +
      report.leverTotals.batch +
      report.leverTotals.routing +
      report.leverTotals.committedCapacity;

    expect(totalLevers).toBeCloseTo(
      report.totalBaselineMonthly - report.totalOptimizedMonthly,
      6
    );
  });
});