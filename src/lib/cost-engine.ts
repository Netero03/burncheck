import {
  MODEL_CATALOG,
  ModelSpec,
  QualityTier,
  getMaxAllowedTier,
  isModelEligibleForTask,
} from "@/data/models";
import { TaskType, WorkloadLine } from "@/types/workload";

export const METERLINE_COMMITTED_DISCOUNT_RATE = 0.2;
export const ASSUMED_CACHE_HIT_RATE = 0.9; // 1 write per 10 requests in steady state
export const MIN_REQUESTS_FOR_CACHING = 100; // Cold low-volume traffic misses short TTLs

/**
 * Assumed share of requests simple enough to route to a small (Tier 3) model
 * when the user does not mandate strict frontier quality on every call.
 */
export const ROUTING_SPLIT_BY_TASK: Record<TaskType, number> = {
  classification_extraction: 0.6, // Majority are closed-set/unambiguous labels
  summarisation: 0.45,            // Short, single-document digests
  chat: 0.4,                      // Greetings, FAQs, boilerplate acknowledgments
  rag_qa: 0.35,                   // Direct single-chunk factoid lookups
  code_generation: 0.2,           // Boilerplate, docstrings, simple type stubs
  agentic_multistep: 0.15,        // Only trivial routing/triage turns
};

export interface ModelOptionSummary {
  modelId: string;
  name: string;
  providerLabel: string;
  sizeClass: ModelSpec["sizeClass"];
  tier: QualityTier;
  inputPricePer1M: number;
  outputPricePer1M: number;
  listMonthlyCost: number;
  savingsVsCurrent: number;
  tradeOffNote: string;
  sourceUrl: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface LeverStepBreakdown {
  baselineCost: number;
  afterDowngradeCost: number;
  afterCachingCost: number;
  afterBatchCost: number;
  afterRoutingCost: number;
  finalCost: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedCapacitySavings: number;
  totalSavings: number;
}

export interface LineCostResult {
  lineId: string;
  label: string;
  currentModel: ModelSpec;
  currentModelMeetsQualityRequirement: boolean;
  recommendedModel: ModelSpec;
  routingTargetModel: ModelSpec | null;
  routingShareApplied: number;
  effectiveCacheHitRateApplied: number;
  breakdown: LeverStepBreakdown;
  topThreeModels: ModelOptionSummary[];
  reason: string;
  assumptions: string[];
}

export type SavingsBand =
  | "low_already_efficient" // < $50/month total savings
  | "moderate"              // $50 - $1,000/month total savings
  | "high_meterline_cta";   // > $1,000/month total savings

export interface WorkloadCostReport {
  lines: LineCostResult[];
  totalBaselineMonthly: number;
  totalOptimizedMonthly: number;
  totalOptimizedWithoutMeterlineMonthly: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  leverTotals: {
    downgrade: number;
    caching: number;
    batch: number;
    routing: number;
    committedCapacity: number;
  };
  savingsBand: SavingsBand;
  leverOrderExplanation: string[];
}

export function findModelById(modelId: string): ModelSpec {
  const model = MODEL_CATALOG.find((m) => m.id === modelId);
  if (!model) {
    throw new Error(`Unknown modelId in cost engine: "${modelId}"`);
  }
  return model;
}

/** Standard list-price monthly spend before any caching, batch, routing, or commitment levers. */
export function calculateListMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputTokensM * model.inputPricePer1M + outputTokensM * model.outputPricePer1M;
}

/**
 * Blended effective input rate per 1M tokens accounting for cache write surcharges
 * (e.g., Anthropic's 1.25x 5-min TTL write price). Never exceeds list input price.
 */
export function calculateEffectiveInputPricePer1M(
  model: ModelSpec,
  repeatedPrefixShare: number,
  requestsPerMonth: number
): { effectiveRate: number; hitRateApplied: number } {
  const prefixShare = Math.min(1, Math.max(0, repeatedPrefixShare));
  if (prefixShare === 0 || requestsPerMonth < MIN_REQUESTS_FOR_CACHING) {
    return { effectiveRate: model.inputPricePer1M, hitRateApplied: 0 };
  }

  const blendedCachedPrefixRate =
    (1 - ASSUMED_CACHE_HIT_RATE) * model.cacheWritePricePer1M +
    ASSUMED_CACHE_HIT_RATE * model.cacheReadPricePer1M;

  // Guard: if a provider's cache write surcharge outweighs reads, disable caching
  if (blendedCachedPrefixRate >= model.inputPricePer1M) {
    return { effectiveRate: model.inputPricePer1M, hitRateApplied: 0 };
  }

  const effectiveRate =
    (1 - prefixShare) * model.inputPricePer1M + prefixShare * blendedCachedPrefixRate;

  return { effectiveRate, hitRateApplied: ASSUMED_CACHE_HIT_RATE };
}

/** Calculates a model's monthly cost after applying caching and batch sequentially. */
function calculateCostAfterCachingAndBatch(
  model: ModelSpec,
  line: WorkloadLine
): { afterCaching: number; afterBatch: number; hitRateApplied: number } {
  const inputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputTokensM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;

  const { effectiveRate, hitRateApplied } = calculateEffectiveInputPricePer1M(
    model,
    line.repeatedPrefixShare,
    line.requestsPerMonth
  );

  const afterCaching =
    inputTokensM * effectiveRate + outputTokensM * model.outputPricePer1M;

  const batchShare = Math.min(1, Math.max(0, line.batchEligibleShare));
  const afterBatch = afterCaching * (1 - batchShare * model.batchDiscountRate);

  return { afterCaching, afterBatch, hitRateApplied };
}

function getEligibleModelsForLine(line: WorkloadLine): ModelSpec[] {
  const maxTier = getMaxAllowedTier(line.taskType, line.qualityRequirement);
  return MODEL_CATALOG.filter(
    (model) =>
      isModelEligibleForTask(model, line.taskType) &&
      model.tiersByTask[line.taskType] <= maxTier
  );
}

function getCheapestSmallRoutingTarget(line: WorkloadLine): ModelSpec | null {
  const smallModels = MODEL_CATALOG.filter(
    (model) =>
      isModelEligibleForTask(model, line.taskType) &&
      model.tiersByTask[line.taskType] === 3
  );
  if (smallModels.length === 0) return null;

  return smallModels.sort(
    (a, b) =>
      calculateCostAfterCachingAndBatch(a, line).afterBatch -
      calculateCostAfterCachingAndBatch(b, line).afterBatch
  )[0];
}

function buildOneSentenceReason(
  current: ModelSpec,
  recommended: ModelSpec,
  line: WorkloadLine,
  currentMeetsQualityRequirement: boolean,
  breakdown: LeverStepBreakdown,
  routingTarget: ModelSpec | null,
  routingShare: number
): string {
  const parts: string[] = [];

  if (!currentMeetsQualityRequirement) {
    const listCostChange = breakdown.afterDowngradeCost - breakdown.baselineCost;
    const costChangeText =
      listCostChange >= 0
        ? `raises list-price spend by ${formatUsd(listCostChange)}/month`
        : `reduces list-price spend by ${formatUsd(Math.abs(listCostChange))}/month`;
    parts.push(
      `your current model is below your selected quality requirement for ${line.taskType.replace(/_/g, " ")}; switching to ${recommended.name} is required and ${costChangeText} before other levers`
    );
  } else if (recommended.id !== current.id) {
    parts.push(
      `switching from ${current.name} to ${recommended.name} meets your quality target for ${line.taskType.replace(/_/g, " ")} at lower token cost`
    );
  } else {
    parts.push(`${current.name} is already the lowest-cost eligible model for this task`);
  }

  if (breakdown.cachingSavings > 0.01) {
    parts.push(`caching the ${Math.round(line.repeatedPrefixShare * 100)}% repeated prefix saves more`);
  }
  if (breakdown.batchSavings > 0.01) {
    parts.push(`batching ${Math.round(line.batchEligibleShare * 100)}% of async volume cuts list rates`);
  }
  if (breakdown.routingSavings > 0.01 && routingTarget) {
    parts.push(
      `routing ${Math.round(routingShare * 100)}% of simple traffic to ${routingTarget.name} trims the rest`
    );
  }

  const joined =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;

  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

export function calculateLineCost(line: WorkloadLine): LineCostResult {
  const currentModel = findModelById(line.modelId);
  const baselineCost = calculateListMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Rank eligible models by list-price monthly spend to keep Step 2 isolated from caching/batch
  const rankedEligible = getEligibleModelsForLine(line)
    .map((model) => ({
      model,
      listMonthlyCost: calculateListMonthlyCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.listMonthlyCost - b.listMonthlyCost);

  const cheapestEligible = rankedEligible[0];
  const currentModelMeetsQualityRequirement = rankedEligible.some(
    ({ model }) => model.id === currentModel.id
  );

  // A model that misses the selected quality tier must be replaced, even if the
  // cheapest eligible option costs more than the current model.
  const shouldSwitchModel =
    cheapestEligible &&
    (!currentModelMeetsQualityRequirement ||
      cheapestEligible.listMonthlyCost < baselineCost - 1e-9);
  const recommendedModel = shouldSwitchModel
    ? cheapestEligible.model
    : currentModel;
  const afterDowngradeCost = shouldSwitchModel
    ? cheapestEligible.listMonthlyCost
    : baselineCost;
  const downgradeSavings = baselineCost - afterDowngradeCost;

  // Step 3 & Step 4: Prompt caching, then Batch pricing — strictly on recommendedModel
  const {
    afterCaching: afterCachingCost,
    afterBatch: afterBatchCost,
    hitRateApplied,
  } = calculateCostAfterCachingAndBatch(recommendedModel, line);
  const cachingSavings = Math.max(0, afterDowngradeCost - afterCachingCost);
  const batchSavings = Math.max(0, afterCachingCost - afterBatchCost);

  // Step 5: Smart routing on remaining mid-tier/flagship workloads (respects must_stay_frontier)
  let routingTargetModel: ModelSpec | null = null;
  let routingShareApplied = 0;
  let afterRoutingCost = afterBatchCost;

  const canRoute =
    line.qualityRequirement !== "must_stay_frontier" &&
    recommendedModel.tiersByTask[line.taskType] < 3;

  if (canRoute) {
    const candidateTarget = getCheapestSmallRoutingTarget(line);
    if (candidateTarget && candidateTarget.id !== recommendedModel.id) {
      const targetAfterCachingAndBatch = calculateCostAfterCachingAndBatch(
        candidateTarget,
        line
      ).afterBatch;

      if (targetAfterCachingAndBatch < afterBatchCost) {
        const split = ROUTING_SPLIT_BY_TASK[line.taskType];
        routingTargetModel = candidateTarget;
        routingShareApplied = split;
        afterRoutingCost =
          (1 - split) * afterBatchCost + split * targetAfterCachingAndBatch;
      }
    }
  }
  const routingSavings = Math.max(0, afterBatchCost - afterRoutingCost);

  // Step 6: Meterline committed-use capacity (flat 20% off remaining spend)
  const committedCapacitySavings = afterRoutingCost * METERLINE_COMMITTED_DISCOUNT_RATE;
  const finalCost = afterRoutingCost - committedCapacitySavings;
  const totalSavings = baselineCost - finalCost;

  const breakdown: LeverStepBreakdown = {
    baselineCost,
    afterDowngradeCost,
    afterCachingCost,
    afterBatchCost,
    afterRoutingCost,
    finalCost,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    committedCapacitySavings,
    totalSavings,
  };

  // Top 3 model options for comparison table
  const topThreeModels: ModelOptionSummary[] = rankedEligible
    .slice(0, 3)
    .map(({ model, listMonthlyCost }) => ({
      modelId: model.id,
      name: model.name,
      providerLabel: model.providerLabel,
      sizeClass: model.sizeClass,
      tier: model.tiersByTask[line.taskType],
      inputPricePer1M: model.inputPricePer1M,
      outputPricePer1M: model.outputPricePer1M,
      listMonthlyCost,
      savingsVsCurrent: baselineCost - listMonthlyCost,
      tradeOffNote: model.tradeOffNote,
      sourceUrl: model.sourceUrl,
      isCurrent: model.id === currentModel.id,
      isRecommended: model.id === recommendedModel.id,
    }));

  const assumptions: string[] = [
    `Prompt caching assumes ${Math.round(ASSUMED_CACHE_HIT_RATE * 100)}% cache hits for workloads with ${MIN_REQUESTS_FOR_CACHING}+ requests per month.`,
    "Batch pricing applies to the recommended model after caching.",
    "Meterline's 20% discount applies to the remaining spend.",
  ];
  if (routingShareApplied > 0 && routingTargetModel) {
    assumptions.push(
      `Routing sends ${Math.round(routingShareApplied * 100)}% of easy ${line.taskType.replace(/_/g, " ")} requests to ${routingTargetModel.name}.`
    );
  }

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    currentModelMeetsQualityRequirement,
    recommendedModel,
    routingTargetModel,
    routingShareApplied,
    effectiveCacheHitRateApplied: hitRateApplied,
    breakdown,
    topThreeModels,
    reason: buildOneSentenceReason(
      currentModel,
      recommendedModel,
      line,
      currentModelMeetsQualityRequirement,
      breakdown,
      routingTargetModel,
      routingShareApplied
    ),
    assumptions,
  };
}

export function calculateWorkloadReport(lines: WorkloadLine[]): WorkloadCostReport {
  const lineResults = lines.map(calculateLineCost);

  const totals = lineResults.reduce(
    (acc, r) => {
      acc.baseline += r.breakdown.baselineCost;
      acc.afterRouting += r.breakdown.afterRoutingCost;
      acc.final += r.breakdown.finalCost;
      acc.downgrade += r.breakdown.downgradeSavings;
      acc.caching += r.breakdown.cachingSavings;
      acc.batch += r.breakdown.batchSavings;
      acc.routing += r.breakdown.routingSavings;
      acc.committedCapacity += r.breakdown.committedCapacitySavings;
      return acc;
    },
    {
      baseline: 0,
      afterRouting: 0,
      final: 0,
      downgrade: 0,
      caching: 0,
      batch: 0,
      routing: 0,
      committedCapacity: 0,
    }
  );

  const totalMonthlySavings = totals.baseline - totals.final;
  const hasQualityRequirementMismatch = lineResults.some(
    (line) => !line.currentModelMeetsQualityRequirement
  );
  const savingsBand: SavingsBand =
    totalMonthlySavings > 1000
      ? "high_meterline_cta"
      : totalMonthlySavings < 50 && !hasQualityRequirementMismatch
        ? "low_already_efficient"
        : "moderate";

  return {
    lines: lineResults,
    totalBaselineMonthly: totals.baseline,
    totalOptimizedMonthly: totals.final,
    totalOptimizedWithoutMeterlineMonthly: totals.afterRouting,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    leverTotals: {
      downgrade: totals.downgrade,
      caching: totals.caching,
      batch: totals.batch,
      routing: totals.routing,
      committedCapacity: totals.committedCapacity,
    },
    savingsBand,
    leverOrderExplanation: [
      "1. Model downgrade: use the cheapest model that meets the task's quality requirement.",
      "2. Prompt caching: apply the recommended model's cache rates.",
      "3. Batch pricing: discount the eligible 24-hour async traffic that remains.",
      "4. Routing: send a task-specific share of simple requests to a smaller model. Disabled for frontier-only requirements.",
      "5. Meterline committed capacity: apply a 20% discount to the remaining spend.",
    ],
  };
}

export function formatUsd(amount: number): string {
  if (Math.abs(amount) > 0 && Math.abs(amount) < 1) {
    return `$${amount.toFixed(2)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(amount) >= 100 ? 0 : 2,
  }).format(amount);
}