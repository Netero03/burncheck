"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { WorkloadLine } from "@/types/workload";
import {
  MAX_INTAKE_DESCRIPTION_LENGTH,
  MIN_INTAKE_DESCRIPTION_LENGTH,
} from "@/lib/intake-schema";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Code review assistant on Claude Sonnet handling 15k PRs/month (~2,500 input tokens) plus a weekly summary job on Opus for 2k docs.",
];

interface IntakeBoxProps {
  onParsed: (lines: WorkloadLine[], notes?: string) => void;
  onJumpToManual?: () => void;
  onStatusMessage: (message: string) => void;
}

export function IntakeBox({
  onParsed,
  onJumpToManual,
  onStatusMessage,
}: IntakeBoxProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    lineCount: number;
    inferredCount: number;
    notes?: string;
  } | null>(null);

  const trimmedLength = description.trim().length;
  const canSubmit =
    trimmedLength >= MIN_INTAKE_DESCRIPTION_LENGTH &&
    trimmedLength <= MAX_INTAKE_DESCRIPTION_LENGTH &&
    !isLoading;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessInfo(null);
    onStatusMessage("Parsing workload description.");

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data?.ok || !Array.isArray(data.lines)) {
        setErrorMessage(
          data?.message ||
            "The parser is unavailable. Enter your workload in the form below."
        );
        onStatusMessage("Parsing failed. Enter workload details below.");
        return;
      }

      const parsedLines = data.lines as WorkloadLine[];
      const inferredCount = parsedLines.reduce(
        (sum, line) => sum + (line.inferredFields?.length ?? 0),
        0
      );

      setSuccessInfo({
        lineCount: parsedLines.length,
        inferredCount,
        notes: typeof data.notes === "string" ? data.notes : undefined,
      });
      onStatusMessage(
        `Found ${parsedLines.length} workload ${parsedLines.length === 1 ? "line" : "lines"}. Check values marked auto before calculating.`,
      );
      onParsed(parsedLines, data.notes);
    } catch {
      setErrorMessage(
        "Network error while contacting the parser. Enter your workload in the form below."
      );
      onStatusMessage("Parser network error. Enter workload details below.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="rounded-sm border-border bg-card shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-xl font-semibold">
            1. Describe your workflow
          </h2>
        </div>
        <CardDescription>
          Describe your endpoints or traffic in plain English. Double-check the extracted numbers before running the estimate.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="plain-english-intake" className="sr-only">
              Describe your LLM workload in plain English
            </label>
            <div className="border border-input bg-background">
              <textarea
                id="plain-english-intake"
                rows={3}
                value={description}
                maxLength={MAX_INTAKE_DESCRIPTION_LENGTH}
                onChange={(e) => setDescription(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    void handleSubmit();
                  }
                }}
                aria-describedby="intake-char-count"
                placeholder='Example: "A support bot handles 40k chats/month, and a nightly job tags 200k tickets."'
                className="flex w-full resize-y bg-transparent px-3 py-3 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Tip: press <kbd className="border border-border px-1">Ctrl</kbd>+
                <kbd className="border border-border px-1">Enter</kbd> to parse
              </span>
              <span id="intake-char-count">
                {description.length} / {MAX_INTAKE_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Try an example:</span>
            {EXAMPLE_PROMPTS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setDescription(sample);
                  setErrorMessage(null);
                }}
                className="pressable border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-burn hover:text-foreground"
              >
                {idx === 0 ? "Support bot + ticket tagger" : "PR reviewer + summary job"}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="submit"
              disabled={!canSubmit}
              variant={canSubmit ? "default" : "outline"}
              className={
                canSubmit
                  ? ""
                  : "border-border bg-muted text-muted-foreground disabled:opacity-100"
              }
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Parsing workload...
                </>
              ) : (
                "Fill form from description"
              )}
            </Button>
            {onJumpToManual && (
              <Button type="button" variant="ghost" size="sm" onClick={onJumpToManual}>
                Enter details manually
              </Button>
            )}
          </div>
        </form>

        <div className="space-y-2">
          {errorMessage && (
            <Alert role="presentation" variant="destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Enter workload details below</AlertTitle>
              <AlertDescription className="mt-1 space-y-2">
                <p>{errorMessage}</p>
                {onJumpToManual && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onJumpToManual}
                    className="border-destructive/40 bg-background text-foreground"
                  >
                    Jump to manual form
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}

          {successInfo && (
            <Alert
              role="presentation"
              className="border-emerald-300 bg-emerald-50 text-emerald-950"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <AlertTitle>
                Review {successInfo.lineCount} workload{" "}
                {successInfo.lineCount === 1 ? "line" : "lines"}
              </AlertTitle>
              <AlertDescription className="mt-1 space-y-1 text-emerald-900">
                <p>
                  {successInfo.inferredCount > 0
                    ? `${successInfo.inferredCount} values were estimated and tagged auto. Check them before calculating.`
                    : "No values needed estimating. Check the fields before calculating."}
                </p>
                {successInfo.notes && (
                  <p className="text-xs italic opacity-90">
                    Parser note: {successInfo.notes}
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  );
}