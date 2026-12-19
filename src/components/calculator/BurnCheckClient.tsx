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
import { WorkloadCostReport, calculateWorkloadReport } from "@/lib/cost-engine";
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

  const scrollToElement = (id: string) => {
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const handleLinesChange = (nextLines: WorkloadLine[]) => {
    saveWorkloads(nextLines);
    if (report) {
      setIsReportStale(true);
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
  };

  return (
    <div className="space-y-10">
      <IntakeBox
        onParsed={handleParsedFromIntake}
        onJumpToManual={() => scrollToElement("workload-editor-section")}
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
            <Alert className="border-amber-300 bg-amber-50 text-amber-950">
              <AlertCircle
                className="h-4 w-4 text-amber-700"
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
                  className="bg-amber-900 text-white hover:bg-amber-800"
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
