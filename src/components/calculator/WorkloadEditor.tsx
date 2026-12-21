"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { MODEL_CATALOG } from "@/data/models";
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/types/workload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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

function AutoTag() {
  return (
    <span
      className="ml-1 inline-flex rounded-sm bg-muted px-1.5 py-0.5 font-sans text-[10px] font-normal normal-case tracking-normal text-muted-foreground"
      title="Estimated from the description"
    >
      auto
    </span>
  );
}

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
    "flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 font-mono text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  return (
    <section aria-labelledby="workload-editor-heading" className="workload-ledger space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="workload-editor-heading"
            className="font-heading text-2xl font-semibold tracking-tight"
          >
            2. Review inputs
          </h2>
          <p className="text-sm text-muted-foreground">
            Check each workload and adjust the numbers. Changes are saved in this browser.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addLine}
          disabled={lines.length >= 10}
          className="rounded-sm font-mono text-xs"
        >
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add workload
        </Button>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const providerModels = MODEL_CATALOG.filter(
            (m) => m.provider === line.provider,
          );

          return (
            <Card key={line.id} className="ledger-row rounded-none border-x-0 border-b-0 border-t border-border bg-transparent shadow-none">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-0 pb-3 pt-4">
                <div className="min-w-0 flex flex-1 flex-wrap items-center gap-2 pr-4">
                  <h3 className="sr-only">
                    Workload line {index + 1}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="text-xs text-muted-foreground"
                  >
                    Workload {index + 1}
                  </span>
                  <Label htmlFor={`label-${line.id}`} className="sr-only">
                    Workload label
                  </Label>
                  <Input
                    id={`label-${line.id}`}
                    value={line.label}
                    onChange={(e) =>
                      updateLine(line.id, { label: e.target.value })
                    }
                    className="min-w-0 max-w-xs flex-1 rounded-sm border-transparent bg-transparent font-heading text-base font-semibold shadow-none focus-visible:border-input"
                    placeholder="e.g., Support Chatbot"
                    maxLength={100}
                  />
                  {line.inferredFields.length > 0 && (
                    <Badge
                      variant="outline"
                      className="max-w-full rounded-full border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                    >
                      {line.inferredFields.length} fields to review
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

              <CardContent className="grid gap-x-4 gap-y-5 px-0 sm:grid-cols-2 lg:grid-cols-4">
                <h4 className="col-span-full border-b border-dashed border-border pb-2 text-sm font-semibold text-foreground">
                  Model and task
                </h4>
                <div className="space-y-1.5">
                  <Label htmlFor={`provider-${line.id}`}>
                    Provider{" "}
                    {isInferred(line, "provider") && (
                      <AutoTag />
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
                      <AutoTag />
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
                      <AutoTag />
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
                      <AutoTag />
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

                <h4 className="col-span-full border-b border-dashed border-border pb-2 text-sm font-semibold text-foreground">
                  Monthly traffic
                </h4>
                <div className="space-y-1.5">
                  <Label htmlFor={`requests-${line.id}`}>
                    Requests / Month{" "}
                    {isInferred(line, "requestsPerMonth") && (
                      <AutoTag />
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
                      <AutoTag />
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
                      <AutoTag />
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
                        <AutoTag />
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
                        <AutoTag />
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
        <Button
          type="button"
          size="lg"
          onClick={onCalculate}
          className="pressable h-11 rounded-sm"
        >
          Calculate monthly costs
        </Button>
      </div>
    </section>
  );
}
