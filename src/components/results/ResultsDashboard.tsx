"use client";

import React from "react";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Edit3,
  Info,
} from "lucide-react";
import { WorkloadCostReport, formatUsd } from "@/lib/cost-engine";
import { LeverChart } from "@/components/results/LeverChart";
import { ModelComparison } from "@/components/results/ModelComparison";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LeadCaptureForm } from "@/components/results/LeadCaptureForm";
import { AnimatedMoney } from "@/components/results/AnimatedMoney";
import { WorkloadLine } from "@/types/workload";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ResultsDashboardProps {
  lines: WorkloadLine[];
  report: WorkloadCostReport;
  isStale?: boolean;
  onEditInputs: () => void;
  onOpenLeadForm?: () => void;
}

export function ResultsDashboard({
  lines,
  report,
  isStale = false,
  onEditInputs,
  onOpenLeadForm,
}: ResultsDashboardProps) {
  const reductionPct =
    report.totalBaselineMonthly > 0
      ? (report.totalMonthlySavings / report.totalBaselineMonthly) * 100
      : 0;
  const sharedAssumptions = Array.from(
    new Set(
      report.lines.flatMap((line) =>
        line.assumptions.filter(
          (assumption) => !assumption.startsWith("Routing sends "),
        ),
      ),
    ),
  );
  const qualityMismatchLines = report.lines.filter(
    (line) => line.currentModelMeetsQualityRequirement === false,
  );
  const hasNetCostIncrease = report.totalMonthlySavings < 0;

  const handleCtaClick = () => {
    if (onOpenLeadForm) {
      onOpenLeadForm();
      return;
    }
    const target = document.getElementById("save-report");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="results-dashboard"
      aria-labelledby="results-heading"
      className="space-y-6 scroll-mt-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="results-heading"
            className="font-heading text-3xl font-semibold tracking-tight text-foreground"
          >
            3. Cost breakdown
          </h2>
          <p className="text-sm text-muted-foreground">
            Based on provider list prices checked Dec 16, 2026. Actual bills vary with prompt sizes and traffic.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onEditInputs}>
          <Edit3 className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Edit workloads
        </Button>
      </div>

      {qualityMismatchLines.length > 0 && (
        <Alert className="border-burn/40 bg-muted text-foreground">
          <AlertTitle>Some current models miss your quality requirement</AlertTitle>
          <AlertDescription>
            {qualityMismatchLines
              .map((line) => line.label)
              .join(", ")}{" "}
            will use the cheapest model that meets the selected tier. That model
            change can increase the estimate before other savings are applied.
          </AlertDescription>
        </Alert>
      )}

      <div className="overflow-hidden border border-border bg-card">
        <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="p-5 sm:p-6">
            <p className="eyebrow">Current monthly burn</p>
            <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-burn">
              {formatUsd(report.totalBaselineMonthly)}<span className="text-sm text-muted-foreground"> /mo</span>
            </p>
            <p className="mt-2 font-mono text-xs text-muted-foreground">{formatUsd(report.totalBaselineMonthly * 12)}/yr at published list rates</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="eyebrow">
              {hasNetCostIncrease ? "Quality-target monthly cost" : "Optimized monthly"}
            </p>
            <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-foreground">
              {formatUsd(report.totalOptimizedMonthly)}<span className="text-sm text-muted-foreground"> /mo</span>
            </p>
            <p className="mt-2 font-mono text-xs text-muted-foreground">{formatUsd(report.totalOptimizedWithoutMeterlineMonthly)}/mo before Meterline&apos;s 20% discount</p>
          </div>
          <div className="bg-savings/10 p-5 sm:p-6">
            <p className="eyebrow text-savings">
              {hasNetCostIncrease ? "Net annual cost increase" : "Potential annual savings"}
            </p>
            <p className={`mt-2 font-mono text-3xl font-medium tabular-nums ${hasNetCostIncrease ? "text-burn" : "text-savings"}`}>
              <AnimatedMoney amount={Math.abs(report.totalAnnualSavings)} /><span className="text-sm"> /yr</span>
            </p>
            <p className={`mt-2 font-mono text-xs ${hasNetCostIncrease ? "text-burn" : "text-savings"}`}>
              {formatUsd(Math.abs(report.totalMonthlySavings))}/mo ·{" "}
              {Math.abs(reductionPct).toFixed(1)}%{" "}
              {hasNetCostIncrease ? "increase" : "reduction"}
            </p>
          </div>
        </div>
        <div className="space-y-2 border-t border-border px-5 py-4 sm:px-6">
          <div className="flex items-baseline justify-between gap-3 font-mono text-xs">
            <span className="text-muted-foreground">BURN</span>
            <span className="tabular-nums">{formatUsd(report.totalBaselineMonthly)}/mo</span>
          </div>
          <div className="h-1.5 bg-muted" role="img" aria-label={`Current monthly spend ${formatUsd(report.totalBaselineMonthly)} compared with optimized monthly spend ${formatUsd(report.totalOptimizedMonthly)}`}>
            <div className="h-full bg-burn" style={{ width: "100%" }} />
          </div>
          <div className="flex items-baseline justify-between gap-3 font-mono text-xs">
            <span className="text-muted-foreground">
              {hasNetCostIncrease ? "QUALITY TARGET" : "OPTIMIZED"}
            </span>
            <span className="tabular-nums">{formatUsd(report.totalOptimizedMonthly)}/mo</span>
          </div>
          <div className="h-1.5 bg-muted" aria-hidden="true">
            <div className="h-full bg-savings transition-all duration-700" style={{ width: `${report.totalBaselineMonthly > 0 ? Math.max(0, Math.min(100, (report.totalOptimizedMonthly / report.totalBaselineMonthly) * 100)) : 0}%` }} />
          </div>
        </div>
      </div>

      {/* Show the Meterline option only for reports that qualify. */}
      {report.savingsBand === "high_meterline_cta" && (
        <Card className="rounded-sm border-border bg-muted text-foreground">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="text-sm font-medium text-burn">
                Estimated savings with Meterline
              </div>
              <h3 className="text-xl font-semibold tracking-tight">
                Want help hitting these numbers?
              </h3>
              <p className="max-w-2xl text-sm text-muted-foreground">
                The estimate leaves{" "}
                <strong className="text-foreground">
                  {formatUsd(report.leverTotals.committedCapacity)}/mo
                </strong>{" "}
                in potential savings from committed-capacity pricing. Save your report to request a short call.
              </p>
            </div>
            <Button
              type="button"
              size="lg"
              onClick={handleCtaClick}
              className="shrink-0"
            >
              Save Report &amp; Book Call
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      )}

      {report.savingsBand === "low_already_efficient" && (
        <Card className="rounded-sm border-border bg-muted">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-savings">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Already Running Efficiently
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                Your current setup is already cost-effective
              </h3>
              <p className="max-w-2xl text-sm text-muted-foreground">
                This estimate finds less than $50/month in savings. Get an email if prices change for the models in your workload.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleCtaClick}
              className="shrink-0"
            >
              <Bell className="mr-2 h-4 w-4" aria-hidden="true" />
              Notify me when prices drop for my stack
            </Button>
          </CardContent>
        </Card>
      )}

      {report.savingsBand === "moderate" && (
        <Card className="rounded-sm border-border bg-muted">
          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Save this estimate
              </h3>
              <p className="text-sm text-muted-foreground">
                Email the {formatUsd(report.totalAnnualSavings)}/year breakdown and create a public link without your contact details.
              </p>
            </div>
            <Button type="button" onClick={handleCtaClick} className="shrink-0">
              Save &amp; Share Report
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Savings breakdown chart + anti-double-counting order */}
      <Card className="rounded-sm border-border bg-card">
        <CardHeader>
          <h3 className="font-heading text-xl text-foreground">
            Savings, line by line
          </h3>
          <CardDescription className="text-muted-foreground">
            Savings apply in order to what remains, so discounts don&apos;t double-count.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <LeverChart
            leverTotals={report.leverTotals}
            baselineMonthly={report.totalBaselineMonthly}
          />

          <details className="border border-border bg-muted px-4 py-3">
            <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
              <Info className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              How savings are applied
            </summary>
            <ul className="mt-3 list-disc space-y-1.5 pl-6 text-xs leading-relaxed text-muted-foreground">
              {report.leverOrderExplanation.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </details>
        </CardContent>
      </Card>

      {/* Per-line breakdowns */}
      <div className="space-y-0 border-t border-border">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">
          Per-workload ledger ({report.lines.length}{" "}
          {report.lines.length === 1 ? "line" : "lines"})
        </h3>

        {report.lines.map((line) => {
          const b = line.breakdown;
          const switchedModel = line.currentModel.id !== line.recommendedModel.id;
          const lineSpecificAssumptions = line.assumptions.filter(
            (assumption) => assumption.startsWith("Routing sends "),
          );

          return (
            <Card key={line.lineId} className="rounded-none border-x-0 border-b-0 border-t border-border bg-transparent py-0">
              <CardHeader className="space-y-3 border-b border-border px-0 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="font-heading text-lg text-foreground">
                      {line.label}
                    </h3>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <span className="font-mono text-xs font-medium text-foreground">
                        {line.currentModel.name}
                      </span>{" "}
                      <span className="font-mono tabular-nums text-muted-foreground">
                        ({formatUsd(b.baselineCost)}/mo)
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold text-savings">
                        {switchedModel
                          ? line.recommendedModel.name
                          : `${line.recommendedModel.name} (keep)`}
                      </span>{" "}
                      <span className="font-mono tabular-nums font-medium text-savings">
                        ({formatUsd(b.finalCost)}/mo)
                      </span>
                    </p>
                  </div>

                  <Badge className="rounded-sm bg-muted px-3 py-1 font-mono text-xs font-semibold tabular-nums text-savings hover:bg-muted">
                    Saves <AnimatedMoney amount={b.totalSavings} />/mo
                  </Badge>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {line.reason}
                </p>

                {/* Non-zero lever chips for quick audit */}
                <div className="flex flex-wrap gap-2 font-mono text-[10px]">
                  {b.downgradeSavings >= 0.005 && (
                    <span className="rounded-sm bg-muted px-2 py-1 font-medium tabular-nums text-foreground">
                      Downgrade: -{formatUsd(b.downgradeSavings)}
                    </span>
                  )}
                  {b.cachingSavings >= 0.005 && (
                    <span className="rounded-sm bg-muted px-2 py-1 font-medium tabular-nums text-savings">
                      Caching: -{formatUsd(b.cachingSavings)}
                    </span>
                  )}
                  {b.batchSavings >= 0.005 && (
                    <span className="rounded-sm bg-muted px-2 py-1 font-medium tabular-nums text-savings">
                      Batch: -{formatUsd(b.batchSavings)}
                    </span>
                  )}
                  {b.routingSavings >= 0.005 && line.routingTargetModel && (
                    <span className="rounded-sm bg-muted px-2 py-1 font-medium tabular-nums text-savings">
                      Routing ({Math.round(line.routingShareApplied * 100)}% to{" "}
                      {line.routingTargetModel.name}): -
                      {formatUsd(b.routingSavings)}
                    </span>
                  )}
                  <span className="rounded-sm bg-muted px-2 py-1 font-medium tabular-nums text-savings">
                    Meterline 20%: -{formatUsd(b.committedCapacitySavings)}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 px-0 pb-4 pt-4">
                <ModelComparison
                  options={line.topThreeModels}
                  lineLabel={line.label}
                />

                {lineSpecificAssumptions.length > 0 && (
                  <p className="border-l-2 border-border pl-3 text-xs leading-relaxed text-muted-foreground">
                    {lineSpecificAssumptions.join(" ")}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
        {sharedAssumptions.length > 0 && (
          <div className="space-y-2 border-t border-border py-4">
            <h4 className="text-sm font-semibold text-foreground">
              Shared assumptions
            </h4>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
              {sharedAssumptions.map((assumption) => (
                <li key={assumption}>{assumption}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div id="save-report" className="scroll-mt-6">
        <LeadCaptureForm lines={lines} report={report} isStale={isStale} />
      </div>
    </section>
  );
}