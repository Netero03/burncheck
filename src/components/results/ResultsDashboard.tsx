"use client";

import React from "react";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Edit3,
  Info,
  ShieldCheck,
  TrendingDown,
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
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ResultsDashboardProps {
  report: WorkloadCostReport;
  onEditInputs: () => void;
  onOpenLeadForm?: () => void;
}

export function ResultsDashboard({
  report,
  onEditInputs,
  onOpenLeadForm,
}: ResultsDashboardProps) {
  const reductionPct =
    report.totalBaselineMonthly > 0
      ? (report.totalMonthlySavings / report.totalBaselineMonthly) * 100
      : 0;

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
      {/* Top heading + action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="results-heading"
            className="text-2xl font-bold tracking-tight text-slate-950"
          >
            Your Cost Optimization Report
          </h2>
          <p className="text-sm text-slate-600">
            Deterministic calculation using verified December 16, 2026 provider list prices.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onEditInputs}>
          <Edit3 className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Edit workloads
        </Button>
      </div>

      {/* Headline KPI strip */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Current Monthly Spend
            </CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums tracking-tight text-slate-950">
              {formatUsd(report.totalBaselineMonthly)}
              <span className="ml-1 text-base font-medium text-slate-600">
                /mo
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {formatUsd(report.totalBaselineMonthly * 12)}/year at published list rates
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Optimized Monthly Spend
            </CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums tracking-tight text-slate-950">
              {formatUsd(report.totalOptimizedMonthly)}
              <span className="ml-1 text-base font-medium text-slate-600">
                /mo
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {formatUsd(report.totalOptimizedWithoutMeterlineMonthly)}/mo self-serve before Meterline&apos;s 20% discount
          </CardContent>
        </Card>

        <Card className="border-emerald-300 bg-emerald-50">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-900">
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              Potential Annual Savings
            </CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums tracking-tight text-emerald-950">
              {formatUsd(report.totalAnnualSavings)}
              <span className="ml-1 text-base font-medium text-emerald-900">
                /yr
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs font-medium text-emerald-900">
            {formatUsd(report.totalMonthlySavings)}/mo saved ({reductionPct.toFixed(1)}% reduction)
          </CardContent>
        </Card>
      </div>

      {/* Conditional CTA Banner strictly matching savingsBand */}
      {report.savingsBand === "high_meterline_cta" && (
        <Card className="border-slate-900 bg-slate-950 text-white">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                High-Impact Workload Detected
              </div>
              <h3 className="text-xl font-bold tracking-tight">
                Lock in {formatUsd(report.totalMonthlySavings)}/mo in savings with Meterline
              </h3>
              <p className="max-w-2xl text-sm text-slate-300">
                Self-serve optimizations leave{" "}
                <strong className="text-white">
                  {formatUsd(report.leverTotals.committedCapacity)}/mo
                </strong>{" "}
                on the table. Meterline handles committed-use API capacity and automatic model routing behind a single endpoint—save your report below to book a quick walkthrough.
              </p>
            </div>
            <Button
              type="button"
              size="lg"
              onClick={handleCtaClick}
              className="shrink-0 bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            >
              Save Report &amp; Book Call
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      )}

      {report.savingsBand === "low_already_efficient" && (
        <Card className="border-slate-300 bg-slate-50">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Already Running Efficiently
              </div>
              <h3 className="text-lg font-semibold text-slate-950">
                We found under $50/month in savings — no hype, you&apos;re in great shape
              </h3>
              <p className="max-w-2xl text-sm text-slate-700">
                You&apos;re already using cost-effective models for your volume. Switching gateways wouldn&apos;t meaningfully move the needle today, so we won&apos;t invent savings. Want a ping when providers cut prices on your stack?
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleCtaClick}
              className="shrink-0 border-slate-400 bg-white text-slate-900 hover:bg-slate-100"
            >
              <Bell className="mr-2 h-4 w-4" aria-hidden="true" />
              Notify me when prices drop for my stack
            </Button>
          </CardContent>
        </Card>
      )}

      {report.savingsBand === "moderate" && (
        <Card className="border-slate-200 bg-slate-50">
          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-950">
                Save this report and grab a shareable link
              </h3>
              <p className="text-sm text-slate-700">
                Email yourself the full {formatUsd(report.totalAnnualSavings)}/year breakdown—email and company details stay stripped from the public URL.
              </p>
            </div>
            <Button
              type="button"
              variant="default"
              onClick={handleCtaClick}
              className="shrink-0"
            >
              Save &amp; Share Report
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Savings breakdown chart + anti-double-counting order */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-lg text-slate-950">
            Savings Breakdown by Optimization Lever
          </CardTitle>
          <CardDescription className="text-slate-600">
            Each lever runs sequentially on the remaining spend so discounts never overlap or double-count.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <LeverChart
            leverTotals={report.leverTotals}
            baselineMonthly={report.totalBaselineMonthly}
          />

          <details className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-900">
              <Info className="h-4 w-4 text-slate-600" aria-hidden="true" />
              How we prevent double-counting (lever order)
            </summary>
            <ul className="mt-3 space-y-1.5 pl-6 text-xs leading-relaxed text-slate-700 list-disc">
              {report.leverOrderExplanation.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </details>
        </CardContent>
      </Card>

      {/* Per-line breakdowns */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold tracking-tight text-slate-950">
          Per-Workload Breakdown ({report.lines.length}{" "}
          {report.lines.length === 1 ? "line" : "lines"})
        </h3>

        {report.lines.map((line) => {
          const b = line.breakdown;
          const switchedModel = line.currentModel.id !== line.recommendedModel.id;

          return (
            <Card key={line.lineId} className="border-slate-200 bg-white">
              <CardHeader className="space-y-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="text-lg text-slate-950">
                      {line.label}
                    </CardTitle>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                      <span className="font-medium text-slate-900">
                        {line.currentModel.name}
                      </span>{" "}
                      <span className="tabular-nums text-slate-600">
                        ({formatUsd(b.baselineCost)}/mo)
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-slate-500"
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-emerald-900">
                        {switchedModel
                          ? line.recommendedModel.name
                          : `${line.recommendedModel.name} (keep)`}
                      </span>{" "}
                      <span className="tabular-nums font-medium text-emerald-800">
                        ({formatUsd(b.finalCost)}/mo)
                      </span>
                    </p>
                  </div>

                  <Badge className="bg-emerald-100 px-3 py-1 text-xs font-semibold tabular-nums text-emerald-900 hover:bg-emerald-100">
                    Saves {formatUsd(b.totalSavings)}/mo
                  </Badge>
                </div>

                <p className="text-sm leading-relaxed text-slate-700">
                  {line.reason}
                </p>

                {/* Non-zero lever chips for quick audit */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {b.downgradeSavings >= 0.005 && (
                    <span className="rounded-md bg-slate-100 px-2 py-1 font-medium tabular-nums text-slate-800">
                      Downgrade: -{formatUsd(b.downgradeSavings)}
                    </span>
                  )}
                  {b.cachingSavings >= 0.005 && (
                    <span className="rounded-md bg-sky-50 px-2 py-1 font-medium tabular-nums text-sky-900">
                      Caching: -{formatUsd(b.cachingSavings)}
                    </span>
                  )}
                  {b.batchSavings >= 0.005 && (
                    <span className="rounded-md bg-indigo-50 px-2 py-1 font-medium tabular-nums text-indigo-900">
                      Batch: -{formatUsd(b.batchSavings)}
                    </span>
                  )}
                  {b.routingSavings >= 0.005 && line.routingTargetModel && (
                    <span className="rounded-md bg-teal-50 px-2 py-1 font-medium tabular-nums text-teal-900">
                      Routing ({Math.round(line.routingShareApplied * 100)}% to{" "}
                      {line.routingTargetModel.name}): -
                      {formatUsd(b.routingSavings)}
                    </span>
                  )}
                  <span className="rounded-md bg-emerald-50 px-2 py-1 font-medium tabular-nums text-emerald-900">
                    Meterline 20%: -{formatUsd(b.committedCapacitySavings)}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <ModelComparison
                  options={line.topThreeModels}
                  lineLabel={line.label}
                />

                <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">
                    Assumptions:{" "}
                  </span>
                  {line.assumptions.join(" ")}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Placeholder target for Day 4 LeadCaptureForm */}
      <div id="save-report" className="scroll-mt-6">
        <Card className="border-dashed border-slate-300 bg-slate-50">
          <CardContent className="p-6 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              {report.savingsBand === "low_already_efficient"
                ? "Price-drop alerts & report link"
                : "Save & share this report"}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Email delivery, persistent Supabase storage, and public shareable URLs with dynamic Open Graph cards are being wired next.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}