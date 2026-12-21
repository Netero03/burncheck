"use client";

import { useState, useSyncExternalStore } from "react";
import { z } from "zod";
import { AlertCircle, RefreshCw } from "lucide-react";
import { IntakeBox } from "@/components/calculator/IntakeBox";
import {
  WORKLOAD_STORAGE_KEY,
  WorkloadEditor,
} from "@/components/calculator/WorkloadEditor";
import { ResultsDashboard } from "@/components/results/ResultsDashboard";
import { LiveMeter } from "@/components/calculator/LiveMeter";
import {
  WorkloadCostReport,
  calculateWorkloadReport,
  formatUsd,
} from "@/lib/cost-engine";
import { WorkloadLine, WorkloadLineSchema } from "@/types/workload";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const StoredLinesSchema = z.array(WorkloadLineSchema).min(1).max(10);

// Deterministic default prevents SSR/client hydration mismatches
const INITIAL_DEFAULT_LINE: WorkloadLine = {
  id: "line-default-0",
  label: "Primary LLM Workload",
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

const DEFAULT_LINES: WorkloadLine[] = [INITIAL_DEFAULT_LINE];

// Module-level external store wrapper for localStorage (keeps snapshots referentially stable)
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedLines: WorkloadLine[] = DEFAULT_LINES;
let storageFallbackActive = false;

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function subscribeToWorkloads(callback: () => void) {
  listeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === WORKLOAD_STORAGE_KEY || event.key === null) {
      cachedRaw = undefined;
      storageFallbackActive = false;
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getClientWorkloadsSnapshot(): WorkloadLine[] {
  if (storageFallbackActive) {
    return cachedLines;
  }

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
  } catch {
    storageFallbackActive = true;
    return cachedLines;
  }

  if (raw === cachedRaw) {
    return cachedLines;
  }

  cachedRaw = raw;
  if (!raw) {
    cachedLines = DEFAULT_LINES;
    return cachedLines;
  }

  try {
    const parsed = StoredLinesSchema.safeParse(JSON.parse(raw));
    cachedLines = parsed.success ? parsed.data : DEFAULT_LINES;
  } catch {
    cachedLines = DEFAULT_LINES;
  }

  return cachedLines;
}

function getServerWorkloadsSnapshot(): WorkloadLine[] {
  return DEFAULT_LINES;
}

function saveWorkloads(nextLines: WorkloadLine[]) {
  cachedLines = nextLines;
  try {
    const serialized = JSON.stringify(nextLines);
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    storageFallbackActive = false;
  } catch {
    // Keep edits in memory if storage is blocked or quota is full
    storageFallbackActive = true;
  }
  notifyListeners();
}

export function BurnCheckClient() {
  const lines = useSyncExternalStore(
    subscribeToWorkloads,
    getClientWorkloadsSnapshot,
    getServerWorkloadsSnapshot,
  );

  const [report, setReport] = useState<WorkloadCostReport | null>(null);
  const [isReportStale, setIsReportStale] = useState(false);
  const [calculatedLines, setCalculatedLines] = useState<WorkloadLine[] | null>(
    null,
  );
  const [announcement, setAnnouncement] = useState("");

  const scrollToElement = (id: string) => {
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    });
  };

  const handleLinesChange = (nextLines: WorkloadLine[]) => {
    saveWorkloads(nextLines);
    if (report) {
      setIsReportStale(true);
      setAnnouncement(
        "Workload changed since the last calculation. Recalculate to refresh the results.",
      );
    }
  };

  const handleParsedFromIntake = (parsedLines: WorkloadLine[]) => {
    saveWorkloads(parsedLines);
    // Force explicit review & edit of inferred fields before calculating
    setReport(null);
    setIsReportStale(false);
    scrollToElement("workload-editor-section");
    setCalculatedLines(null);
  };

  const handleCalculate = () => {
    const computed = calculateWorkloadReport(lines);
    setReport(computed);
    setIsReportStale(false);
    scrollToElement("results-dashboard");
    setCalculatedLines(lines);
    setAnnouncement(
      computed.totalMonthlySavings < 0
        ? `Calculation complete. Meeting the selected quality requirements increases estimated monthly cost by ${formatUsd(Math.abs(computed.totalMonthlySavings))}.`
        : `Calculation complete. Potential monthly savings: ${formatUsd(computed.totalMonthlySavings)}.`,
    );
  };

  return (
    <div className="space-y-12">
      <section className="grid gap-8 border-b border-border pb-10 md:grid-cols-[minmax(0,1.35fr)_minmax(250px,0.65fr)] md:items-end md:gap-12 md:pb-14">
        <div className="space-y-5">
          <h1 className="animate-[row-enter_420ms_ease_80ms_both] max-w-3xl font-heading text-5xl font-semibold leading-[0.98] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Know what your AI workload{" "}
            <span className="burning-title">is burning.</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Add your endpoints, traffic, and token sizes to compare current costs with lower-cost options.
          </p>
        </div>

        <LiveMeter report={report} isStale={isReportStale} />
      </section>

      <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>

      <IntakeBox
        onParsed={handleParsedFromIntake}
        onJumpToManual={() => scrollToElement("workload-editor-section")}
        onStatusMessage={setAnnouncement}
      />

      <div id="workload-editor-section" className="scroll-mt-6">
        <WorkloadEditor
          lines={lines}
          onChange={handleLinesChange}
          onCalculate={handleCalculate}
        />
      </div>

      {report && (
        <div className="space-y-4">
          {isReportStale && (
            <Alert
              role="presentation"
              className="border-burn/40 bg-muted text-foreground"
            >
              <AlertCircle
                className="h-4 w-4 text-burn"
                aria-hidden="true"
              />
              <AlertTitle>Workload changed since last calculation</AlertTitle>
              <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <span>
                  Your inputs were edited. Recalculate to refresh the numbers
                  below.
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCalculate}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <RefreshCw
                    className="mr-1.5 h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  Recalculate now
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <ResultsDashboard
            lines={calculatedLines ?? lines}
            report={report}
            isStale={isReportStale}
            onEditInputs={() => scrollToElement("workload-editor-section")}
          />
        </div>
      )}
    </div>
  );
}
