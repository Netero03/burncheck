import { ProviderId, QualityRequirement, TaskType } from "@/types/workload";

export type QualityTier = 1 | 2 | 3; // 1 = Frontier, 2 = Mid-Tier, 3 = Small/Efficient

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  sizeClass: "flagship" | "mid" | "small";
  inputPricePer1M: number;
  outputPricePer1M: number;
  cacheWritePricePer1M: number;
  cacheReadPricePer1M: number;
  batchDiscountRate: number; // e.g., 0.50 = 50% off standard token rates
  tiersByTask: Record<TaskType, QualityTier>;
  tradeOffNote: string;
  sourceUrl: string;
}

export const MODEL_CATALOG: ModelSpec[] = [
  // ================= OPENAI =================
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    providerLabel: "OpenAI",
    sizeClass: "flagship",
    inputPricePer1M: 8.0,
    outputPricePer1M: 40.0,
    cacheWritePricePer1M: 8.0,
    cacheReadPricePer1M: 0.4,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeOffNote: "Maximum frontier reasoning & multi-step reliability, but highest output token cost.",
    sourceUrl: "https://openai.com/api/pricing/",
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    providerLabel: "OpenAI",
    sizeClass: "mid",
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
    cacheWritePricePer1M: 2.0,
    cacheReadPricePer1M: 0.1,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 2,
      classification_extraction: 1,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeOffNote: "4x cheaper than Astra with strong coding and agentic tool accuracy; slight drop on hardest edge-case reasoning.",
    sourceUrl: "https://openai.com/api/pricing/",
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    providerLabel: "OpenAI",
    sizeClass: "small",
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.5,
    cacheWritePricePer1M: 0.1,
    cacheReadPricePer1M: 0.01,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 3,
      classification_extraction: 2,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "80x cheaper than Astra for high-volume extraction and simple chat; not suited for multi-hop reasoning.",
    sourceUrl: "https://openai.com/api/pricing/",
  },

  // ================= ANTHROPIC =================
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    sizeClass: "flagship",
    inputPricePer1M: 4.0,
    outputPricePer1M: 20.0,
    cacheWritePricePer1M: 5.0,
    cacheReadPricePer1M: 0.2,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeOffNote: "Top-tier agentic coding and nuanced synthesis at half the list price of GPT-6.3 Astra.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    sizeClass: "mid",
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
    cacheWritePricePer1M: 2.5,
    cacheReadPricePer1M: 0.1,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 2,
      classification_extraction: 1,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeOffNote: "Balanced intelligence and speed for production RAG and code generation; 25% cache write surcharge requires >=2 prefix reuses.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    sizeClass: "small",
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.5,
    cacheWritePricePer1M: 0.125,
    cacheReadPricePer1M: 0.01,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 3,
      classification_extraction: 2,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "Ultra-fast classification and extraction ($0.01/1M cached reads); pricing jumps 5x above 100k context.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  // ================= GOOGLE (GEMINI) =================
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
    providerLabel: "Google (Gemini)",
    sizeClass: "flagship",
    inputPricePer1M: 4.0,
    outputPricePer1M: 20.0,
    cacheWritePricePer1M: 4.0,
    cacheReadPricePer1M: 0.2,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    tradeOffNote: "1M context frontier reasoning and multimodal synthesis; higher latency than Hydrogen.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "google",
    providerLabel: "Google (Gemini)",
    sizeClass: "mid",
    inputPricePer1M: 1.5,
    outputPricePer1M: 7.5,
    cacheWritePricePer1M: 1.5,
    cacheReadPricePer1M: 0.075,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeOffNote: "25% cheaper than Sol/Sonnet 5.5 with 1M context window and implicit caching.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "google",
    providerLabel: "Google (Gemini)",
    sizeClass: "small",
    inputPricePer1M: 0.3,
    outputPricePer1M: 2.5,
    cacheWritePricePer1M: 0.3,
    cacheReadPricePer1M: 0.03,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "High-throughput 1M context Flash model; output tokens cost more than GPT-6 Luna or Haiku 5.5.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // ================= MISTRAL =================
  {
    id: "mistral-medium-3.5",
    name: "Mistral Medium 3.5",
    provider: "mistral",
    providerLabel: "Mistral",
    sizeClass: "flagship",
    inputPricePer1M: 1.5,
    outputPricePer1M: 7.5,
    cacheWritePricePer1M: 1.5,
    cacheReadPricePer1M: 1.5,
    batchDiscountRate: 0.0,
    tiersByTask: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeOffNote: "Strong EU-sovereign mid-tier flagship; lacks native batch or cache read discounts.",
    sourceUrl: "https://mistral.ai/pricing/",
  },
  {
    id: "mistral-small-4",
    name: "Mistral Small 4",
    provider: "mistral",
    providerLabel: "Mistral",
    sizeClass: "mid",
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    cacheWritePricePer1M: 0.15,
    cacheReadPricePer1M: 0.15,
    batchDiscountRate: 0.0,
    tiersByTask: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "Hybrid instruct/reasoning small model at $0.15/$0.60 without needing batch windows.",
    sourceUrl: "https://mistral.ai/pricing/",
  },
  {
    id: "ministral-3-3b",
    name: "Ministral 3 3B",
    provider: "mistral",
    providerLabel: "Mistral",
    sizeClass: "small",
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.1,
    cacheWritePricePer1M: 0.1,
    cacheReadPricePer1M: 0.1,
    batchDiscountRate: 0.0,
    tiersByTask: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "Symmetric $0.10/$0.10 pricing makes output-heavy summaries unusually cheap; limited world knowledge.",
    sourceUrl: "https://mistral.ai/pricing/",
  },

  // ================= DEEPSEEK =================
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    sizeClass: "flagship",
    inputPricePer1M: 1.32,
    outputPricePer1M: 3.96,
    cacheWritePricePer1M: 1.32,
    cacheReadPricePer1M: 0.044,
    batchDiscountRate: 0.5, // Off-peak scheduling yields 50% discount
    tiersByTask: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeOffNote: "High reasoning & coding value with 96% cache-hit discount; subject to China-based endpoint data residency.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    sizeClass: "mid",
    inputPricePer1M: 0.3,
    outputPricePer1M: 1.2,
    cacheWritePricePer1M: 0.3,
    cacheReadPricePer1M: 0.006,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 3,
      classification_extraction: 2,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "Supports toggleable thinking mode and $0.006/1M cache hits; peak UTC hours cost 2x off-peak.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
  },
  {
    id: "deepseek-flash-offpeak",
    name: "DeepSeek V4.1 Flash (Off-Peak)",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    sizeClass: "small",
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    cacheWritePricePer1M: 0.15,
    cacheReadPricePer1M: 0.003,
    batchDiscountRate: 0.0,
    tiersByTask: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "Lowest cost per token when batch jobs run outside 01:00–04:00 and 06:00–10:00 UTC.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
  },

  // ================= GROQ (OPEN-WEIGHT) =================
  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B (Groq)",
    provider: "groq",
    providerLabel: "Groq (Open-Weight)",
    sizeClass: "flagship",
    inputPricePer1M: 0.33,
    outputPricePer1M: 0.71,
    cacheWritePricePer1M: 0.33,
    cacheReadPricePer1M: 0.165,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    tradeOffNote: "~500 tok/s LPU inference for open-weight 120B reasoning at 6x lower cost than proprietary mid-tier models.",
    sourceUrl: "https://console.groq.com/docs/models",
  },
  {
    id: "openai/gpt-oss-20b",
    name: "GPT-OSS 20B (Groq)",
    provider: "groq",
    providerLabel: "Groq (Open-Weight)",
    sizeClass: "mid",
    inputPricePer1M: 0.17,
    outputPricePer1M: 0.36,
    cacheWritePricePer1M: 0.17,
    cacheReadPricePer1M: 0.085,
    batchDiscountRate: 0.5,
    tiersByTask: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "~1,000 tok/s ultra-low latency open-weight inference; lower world-knowledge depth than 120B.",
    sourceUrl: "https://console.groq.com/docs/models",
  },
  {
    id: "meta-llama/llama-prompt-guard-2-86m",
    name: "Llama Prompt Guard 2 86M (Groq)",
    provider: "groq",
    providerLabel: "Groq (Open-Weight)",
    sizeClass: "small",
    inputPricePer1M: 0.04,
    outputPricePer1M: 0.04,
    cacheWritePricePer1M: 0.04,
    cacheReadPricePer1M: 0.04,
    batchDiscountRate: 0.0,
    tiersByTask: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    tradeOffNote: "Specialized 86M classifier ($0.04/1M); only eligible for binary/closed classification tasks.",
    sourceUrl: "https://console.groq.com/docs/models",
  },
];

/**
 * Returns the maximum allowed QualityTier number (1 = strictest, 3 = cheapest)
 * for a given task type and user quality requirement.
 */
export function getMaxAllowedTier(
  taskType: TaskType,
  requirement: QualityRequirement
): QualityTier {
  if (requirement === "must_stay_frontier") {
    return taskType === "classification_extraction" ? 1 : 1;
  }
  if (requirement === "good_enough_is_fine") {
    return taskType === "classification_extraction" || taskType === "summarisation"
      ? 3
      : 2;
  }
  return 3; // cheapest_that_works
}

/**
 * Filters out specialized non-generative classifiers when the task requires text generation.
 */
export function isModelEligibleForTask(model: ModelSpec, taskType: TaskType): boolean {
  if (
    model.id === "meta-llama/llama-prompt-guard-2-86m" &&
    taskType !== "classification_extraction"
  ) {
    return false;
  }
  return true;
}