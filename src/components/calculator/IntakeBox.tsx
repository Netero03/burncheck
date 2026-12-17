"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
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
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Code review assistant on Claude Sonnet handling 15k PRs/month (~2,500 input tokens) plus a weekly summary job on Opus for 2k docs.",
];

interface IntakeBoxProps {
  onParsed: (lines: WorkloadLine[], notes?: string) => void;
  onJumpToManual?: () => void;
}

export function IntakeBox({ onParsed, onJumpToManual }: IntakeBoxProps) {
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
            "AI parsing is unavailable right now. Please enter your workload manually below."
        );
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
      onParsed(parsedLines, data.notes);
    } catch {
      setErrorMessage(
        "Network error while reaching the parser. Please fill out the manual form below."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-primary/20 bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
          <CardTitle className="text-lg">
            Describe your workload in plain English
          </CardTitle>
        </div>
        <CardDescription>
          Optional shortcut: we&apos;ll extract structured rows for you to review and edit before calculating costs. All math is 100% deterministic.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="plain-english-intake" className="sr-only">
              Describe your LLM workload in plain English
            </label>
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
              placeholder='Example: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="flex w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Tip: press <kbd className="rounded border px-1">Ctrl</kbd>+
                <kbd className="rounded border px-1">Enter</kbd> to parse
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
                className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
              >
                {idx === 0 ? "Support bot + ticket tagger" : "PR reviewer + summary job"}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" disabled={!canSubmit}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Parsing workload...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                  Fill form from description
                </>
              )}
            </Button>
            {onJumpToManual && (
              <Button type="button" variant="ghost" size="sm" onClick={onJumpToManual}>
                Skip AI — use manual form
              </Button>
            )}
          </div>
        </form>

        <div aria-live="polite" className="space-y-2">
          {errorMessage && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Falling back to manual entry</AlertTitle>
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
            <Alert className="border-emerald-300 bg-emerald-50 text-emerald-950">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <AlertTitle>
                Extracted {successInfo.lineCount} workload{" "}
                {successInfo.lineCount === 1 ? "line" : "lines"} — please review
              </AlertTitle>
              <AlertDescription className="mt-1 space-y-1 text-emerald-900">
                <p>
                  {successInfo.inferredCount > 0
                    ? `${successInfo.inferredCount} missing values were estimated and labeled "(inferred)" below. Adjust any field before clicking Calculate.`
                    : "All fields were extracted cleanly. Review them below before clicking Calculate."}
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