"use client";

import React from "react";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { MODEL_CATALOG } from "@/data/models";
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/types/workload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export const WORKLOAD_STORAGE_KEY = "burncheck_workload_lines_v1";

const PROVIDER_OPTIONS: { value: ProviderId; label: string }[] = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google (Gemini)" },
  { value: "mistral", label: "Mistral" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "groq", label: "Groq (Open-Weight)" },
];

const TASK_OPTIONS: { value: TaskType; label: string }[] = [
  { value: "chat", label: "Chat / Assistant" },
  { value: "classification_extraction", label: "Classification / Extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code_generation", label: "Code Generation" },
  { value: "rag_qa", label: "RAG / Document Q&A" },
  { value: "agentic_multistep", label: "Agentic / Multi-step" },
];

const QUALITY_OPTIONS: {
  value: QualityRequirement;
  label: string;
  hint: string;
}[] = [
  {
    value: "must_stay_frontier",
    label: "Must stay frontier",
    hint: "Strict Tier 1 models only; routing disabled.",
  },
  {
    value: "good_enough_is_fine",
    label: "Good enough is fine",
    hint: "Allows strong mid-tier models (and small models for extraction/summary).",
  },
  {
    value: "cheapest_that_works",
    label: "Cheapest that works",
    hint: "Allows smallest high-efficiency models across the board.",
  },
];

export function createDefaultLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    label: index === 0 ? "Primary LLM Workload" : `Workload ${index + 1}`,
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 50_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    repeatedPrefixShare: 0.3,
    batchEligibleShare: 0,
    inferredFields: [],
  };
}

interface WorkloadEditorProps {
  lines: WorkloadLine[];
  onChange: (lines: WorkloadLine[]) => void;
  onCalculate: () => void;
}

export function WorkloadEditor({
  lines,
  onChange,
  onCalculate,
}: WorkloadEditorProps) {
  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    onChange(
      lines.map((line) => {
        if (line.id !== id) return line;
        const clearedInferred = line.inferredFields.filter(
          (field) => !(field in patch),
        );
        return { ...line, ...patch, inferredFields: clearedInferred };
      }),
    );
  };

  const handleProviderChange = (id: string, provider: ProviderId) => {
    const firstModel = MODEL_CATALOG.find((m) => m.provider === provider);
    updateLine(id, {
      provider,
      modelId: firstModel ? firstModel.id : "gpt-6.3-astra",
    });
  };

  const addLine = () => {
    if (lines.length >= 10) return;
    onChange([...lines, createDefaultLine(lines.length)]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    onChange(lines.filter((l) => l.id !== id));
  };

  const isInferred = (line: WorkloadLine, field: string) =>
    line.inferredFields.includes(field);

  const selectClassName =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  return (
    <section aria-labelledby="workload-editor-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="workload-editor-heading"
            className="text-xl font-semibold tracking-tight"
          >
            Your LLM Workloads
          </h2>
          <p className="text-sm text-muted-foreground">
            Saved automatically in your browser. Add one row per model or
            endpoint.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addLine}
          disabled={lines.length >= 10}
        >
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add Workload Line
        </Button>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const providerModels = MODEL_CATALOG.filter(
            (m) => m.provider === line.provider,
          );

          return (
            <Card key={line.id} className="border-border/80">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div className="flex flex-1 items-center gap-2 pr-4">
                  <CardTitle className="sr-only">
                    Workload line {index + 1}
                  </CardTitle>
                  <Label htmlFor={`label-${line.id}`} className="sr-only">
                    Workload label
                  </Label>
                  <Input
                    id={`label-${line.id}`}
                    value={line.label}
                    onChange={(e) =>
                      updateLine(line.id, { label: e.target.value })
                    }
                    className="max-w-xs font-medium"
                    placeholder="e.g., Support Chatbot"
                    maxLength={100}
                  />
                  {line.inferredFields.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="hidden items-center gap-1 border border-amber-300 bg-amber-50 text-amber-900 sm:inline-flex"
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {line.inferredFields.length} inferred — review
                    </Badge>
                  )}
                </div>
                {lines.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeLine(line.id)}
                    aria-label={`Remove ${line.label}`}
                  >
                    <Trash2
                      className="h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Button>
                )}
              </CardHeader>

              <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`provider-${line.id}`}>
                    Provider{" "}
                    {isInferred(line, "provider") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <select
                    id={`provider-${line.id}`}
                    className={selectClassName}
                    value={line.provider}
                    onChange={(e) =>
                      handleProviderChange(
                        line.id,
                        e.target.value as ProviderId,
                      )
                    }
                  >
                    {PROVIDER_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`model-${line.id}`}>
                    Current Model{" "}
                    {isInferred(line, "modelId") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <select
                    id={`model-${line.id}`}
                    className={selectClassName}
                    value={line.modelId}
                    onChange={(e) =>
                      updateLine(line.id, { modelId: e.target.value })
                    }
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPricePer1M}/${m.outputPricePer1M})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`task-${line.id}`}>
                    Task Type{" "}
                    {isInferred(line, "taskType") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <select
                    id={`task-${line.id}`}
                    className={selectClassName}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(line.id, {
                        taskType: e.target.value as TaskType,
                      })
                    }
                  >
                    {TASK_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`quality-${line.id}`}>
                    Quality Requirement{" "}
                    {isInferred(line, "qualityRequirement") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <select
                    id={`quality-${line.id}`}
                    className={selectClassName}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(line.id, {
                        qualityRequirement: e.target
                          .value as QualityRequirement,
                      })
                    }
                  >
                    {QUALITY_OPTIONS.map((q) => (
                      <option key={q.value} value={q.value}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`requests-${line.id}`}>
                    Requests / Month{" "}
                    {isInferred(line, "requestsPerMonth") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <Input
                    id={`requests-${line.id}`}
                    type="number"
                    min={1}
                    max={10_000_000_000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(line.id, {
                        requestsPerMonth: Math.max(
                          1,
                          Number(e.target.value) || 1,
                        ),
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`input-${line.id}`}>
                    Avg Input Tokens{" "}
                    {isInferred(line, "avgInputTokens") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <Input
                    id={`input-${line.id}`}
                    type="number"
                    min={1}
                    max={2_000_000}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(line.id, {
                        avgInputTokens: Math.max(
                          1,
                          Number(e.target.value) || 1,
                        ),
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`output-${line.id}`}>
                    Avg Output Tokens{" "}
                    {isInferred(line, "avgOutputTokens") && (
                      <span className="text-xs font-normal text-amber-700">
                        (inferred)
                      </span>
                    )}
                  </Label>
                  <Input
                    id={`output-${line.id}`}
                    type="number"
                    min={1}
                    max={200_000}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(line.id, {
                        avgOutputTokens: Math.max(
                          1,
                          Number(e.target.value) || 1,
                        ),
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`prefix-${line.id}`}>
                      Cached Prefix %{" "}
                      {isInferred(line, "repeatedPrefixShare") && (
                        <span className="text-xs font-normal text-amber-700">
                          (inferred)
                        </span>
                      )}
                    </Label>
                    <Input
                      id={`prefix-${line.id}`}
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.repeatedPrefixShare * 100)}
                      onChange={(e) =>
                        updateLine(line.id, {
                          repeatedPrefixShare:
                            Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            ) / 100,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`batch-${line.id}`}>
                      24h Async %{" "}
                      {isInferred(line, "batchEligibleShare") && (
                        <span className="text-xs font-normal text-amber-700">
                          (inferred)
                        </span>
                      )}
                    </Label>
                    <Input
                      id={`batch-${line.id}`}
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.batchEligibleShare * 100)}
                      onChange={(e) =>
                        updateLine(line.id, {
                          batchEligibleShare:
                            Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            ) / 100,
                        })
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button type="button" size="lg" onClick={onCalculate}>
          Calculate Savings Breakdown
        </Button>
      </div>
    </section>
  );
}
