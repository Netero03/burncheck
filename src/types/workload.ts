import { z } from "zod";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const TaskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
]);
export type TaskType = z.infer<typeof TaskTypeSchema>;

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough_is_fine",
  "cheapest_that_works",
]);
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export const WorkloadLineSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(100),
  provider: ProviderIdSchema,
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(1).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().min(0).max(1), // 0.0 to 1.0
  batchEligibleShare: z.number().min(0).max(1),  // 0.0 to 1.0
  inferredFields: z.array(z.string()).default([]),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const IntakeResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema.omit({ id: true })).min(1).max(10),
  notes: z.string().optional(),
});
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;