import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { LeverChart } from "@/components/results/LeverChart";
import { ModelComparison } from "@/components/results/ModelComparison";
import { formatUsd } from "@/lib/cost-engine";
import { getAppUrl } from "@/lib/report-schema";
import { getPublicReportById } from "@/lib/reports-repo";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AnimatedMoney } from "@/components/results/AnimatedMoney";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return {
      title: "Report Not Found — BurnCheck by Meterline",
    };
  }

  const appUrl = getAppUrl();
  const reportUrl = `${appUrl}/report/${record.id}`;
  const ogImageUrl = `${appUrl}/report/${record.id}/opengraph-image`;
  const isLow = record.savingsBand === "low_already_efficient";
  const hasNetCostIncrease = record.totalMonthlySavings < 0;
  const pct =
    record.totalBaselineMonthly > 0
      ? (Math.abs(record.totalMonthlySavings / record.totalBaselineMonthly) * 100).toFixed(0)
      : "0";

  const title = isLow
    ? `Already efficient LLM stack (${formatUsd(record.totalBaselineMonthly)}/mo) — BurnCheck`
    : hasNetCostIncrease
      ? `Quality-compliant LLM stack costs ${formatUsd(Math.abs(record.totalAnnualSavings))}/yr more — BurnCheck`
      : `${formatUsd(record.totalAnnualSavings)}/yr potential LLM savings (${pct}% lower) — BurnCheck`;

  const description = isLow
    ? `Audited ${record.workloadLineCount} workload ${record.workloadLineCount === 1 ? "line" : "lines"} on BurnCheck. Under $50/month left to optimize. Run a free audit on your own LLM stack.`
    : hasNetCostIncrease
      ? `The selected quality requirements increase estimated spend by ${formatUsd(Math.abs(record.totalMonthlySavings))}/month after modeled savings levers.`
    : `Current spend ${formatUsd(record.totalBaselineMonthly)}/mo → optimized ${formatUsd(record.totalOptimizedMonthly)}/mo across ${record.workloadLineCount} workload ${record.workloadLineCount === 1 ? "line" : "lines"}. Deterministic math, zero double-counting.`;

  return {
    title,
    description,
    metadataBase: new URL(appUrl),
    openGraph: {
      title,
      description,
      url: reportUrl,
      siteName: "BurnCheck by Meterline",
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  const { report } = record;
  const reductionPct =
    report.totalBaselineMonthly > 0
      ? (report.totalMonthlySavings / report.totalBaselineMonthly) * 100
      : 0;
  const isLow = report.savingsBand === "low_already_efficient";
  const hasNetCostIncrease = report.totalMonthlySavings < 0;
  const qualityMismatchLines = report.lines.filter(
    (line) => line.currentModelMeetsQualityRequirement === false,
  );
  const createdDate = new Date(record.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const shareText = encodeURIComponent(
    isLow
      ? "I checked our LLM API costs with BurnCheck. Our current setup is already efficient."
      : hasNetCostIncrease
        ? `BurnCheck estimated a ${formatUsd(Math.abs(report.totalAnnualSavings))}/yr cost increase to meet our selected model quality requirements.`
        : `I checked our LLM API costs with BurnCheck and found ${formatUsd(report.totalAnnualSavings)}/yr in estimated savings across ${record.workloadLineCount} workload ${record.workloadLineCount === 1 ? "line" : "lines"}.`
  );
  const shareUrl = encodeURIComponent(`${getAppUrl()}/report/${record.id}`);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center bg-foreground font-mono text-sm font-bold text-background">
              B
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              BurnCheck
            </span>
            <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
              by Meterline
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center justify-center rounded-sm bg-primary px-3 font-mono text-xs font-medium whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Audit your own stack
              <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {/* Public metadata header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <p className="eyebrow flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-savings" aria-hidden="true" />
              Public snapshot · private details removed · {createdDate}
            </p>
            <h1 className="max-w-3xl font-heading text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
              {isLow
                ? "LLM Stack Audit: Already Efficient"
                : hasNetCostIncrease
                  ? `Quality-Compliant Stack Costs ${formatUsd(Math.abs(report.totalAnnualSavings))}/yr More`
                  : `${formatUsd(report.totalAnnualSavings)}/yr in Potential LLM Savings`}
            </h1>
          </div>

          <a
  href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
  target="_blank"
  rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-border bg-card px-3 font-mono text-xs font-medium whitespace-nowrap text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Share on X
          </a>
        </div>

        {qualityMismatchLines.length > 0 && (
          <Alert className="border-burn/40 bg-muted text-foreground">
            <AlertTitle>Some current models miss the selected quality requirement</AlertTitle>
            <AlertDescription>
              {qualityMismatchLines.map((line) => line.label).join(", ")}{" "}
              were replaced with eligible models in this estimate.
            </AlertDescription>
          </Alert>
        )}

        <section aria-label="Monthly and annual receipt summary" className="overflow-hidden border border-border bg-card">
          <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="p-5">
              <p className="eyebrow">Current monthly burn</p>
              <p className="mt-2 font-mono text-3xl tabular-nums text-burn">{formatUsd(report.totalBaselineMonthly)}<span className="text-sm text-muted-foreground"> /mo</span></p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">{formatUsd(report.totalBaselineMonthly * 12)}/yr at list prices</p>
            </div>
            <div className="p-5">
              <p className="eyebrow">
                {hasNetCostIncrease ? "Quality-target monthly cost" : "Optimized monthly"}
              </p>
              <p className="mt-2 font-mono text-3xl tabular-nums">{formatUsd(report.totalOptimizedMonthly)}<span className="text-sm text-muted-foreground"> /mo</span></p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">{formatUsd(report.totalOptimizedWithoutMeterlineMonthly)}/mo before Meterline&apos;s 20% discount</p>
            </div>
            <div className="bg-savings/10 p-5">
              <p className="eyebrow text-savings">
                {isLow
                  ? "Already efficient"
                  : hasNetCostIncrease
                    ? "Net annual cost increase"
                    : "Potential annual savings"}
              </p>
              <p className={`mt-2 font-mono text-3xl tabular-nums ${hasNetCostIncrease ? "text-burn" : "text-savings"}`}><AnimatedMoney amount={Math.abs(report.totalAnnualSavings)} /><span className="text-sm"> /yr</span></p>
              <p className={`mt-2 font-mono text-xs ${hasNetCostIncrease ? "text-burn" : "text-savings"}`}>
                {formatUsd(Math.abs(report.totalMonthlySavings))}/mo ·{" "}
                {Math.abs(reductionPct).toFixed(1)}%{" "}
                {hasNetCostIncrease ? "increase" : "reduction"}
              </p>
            </div>
          </div>
          <div className="space-y-2 border-t border-border px-5 py-4">
            <div className="flex justify-between gap-3 font-mono text-xs"><span className="text-muted-foreground">BURN</span><span>{formatUsd(report.totalBaselineMonthly)}/mo</span></div>
            <div className="h-1.5 bg-muted"><div className="h-full bg-burn" style={{ width: "100%" }} /></div>
            <div className="flex justify-between gap-3 font-mono text-xs"><span className="text-muted-foreground">OPTIMIZED</span><span>{formatUsd(report.totalOptimizedMonthly)}/mo</span></div>
            <div className="h-1.5 bg-muted"><div className="h-full bg-savings" style={{ width: `${report.totalBaselineMonthly > 0 ? Math.max(0, Math.min(100, (report.totalOptimizedMonthly / report.totalBaselineMonthly) * 100)) : 0}%` }} /></div>
          </div>
        </section>

        {/* Lever breakdown */}
        <Card className="rounded-sm border-border bg-card">
          <CardHeader>
            <h2 className="font-heading text-xl">Savings, line by line</h2>
            <CardDescription>
              Savings apply in order to what remains. Caching and batch pricing apply to the recommended model.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LeverChart
              leverTotals={report.leverTotals}
              baselineMonthly={report.totalBaselineMonthly}
            />
          </CardContent>
        </Card>

        {/* Per-line breakdowns with volumes and top-3 comparison */}
        <div className="space-y-0 border-t border-border">
          <h2 className="py-4 font-heading text-lg font-semibold text-foreground">
            Workload ledger ({report.lines.length}{" "}
            {report.lines.length === 1 ? "line" : "lines"})
          </h2>

          {report.lines.map((line, index) => {
            const rawLine = record.workloadLines[index];
            const b = line.breakdown;

            return (
              <Card key={line.lineId} className="rounded-none border-x-0 border-b-0 border-t border-border bg-transparent py-0">
                <CardHeader className="space-y-2 border-b border-border px-0 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="font-heading text-lg">{line.label}</h3>
                      <p className="font-mono text-xs text-muted-foreground">
                        {line.currentModel.name} ({formatUsd(b.baselineCost)}/mo) &rarr;{" "}
                        <strong className="text-savings">
                          {line.recommendedModel.name}
                        </strong>{" "}
                        ({formatUsd(b.finalCost)}/mo)
                      </p>
                      {rawLine && (
                        <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                          {rawLine.requestsPerMonth.toLocaleString("en-US")} req/mo ·{" "}
                          {rawLine.avgInputTokens.toLocaleString("en-US")} in /{" "}
                          {rawLine.avgOutputTokens.toLocaleString("en-US")} out tokens ·{" "}
                          {rawLine.taskType.replace(/_/g, " ")}
                        </p>
                      )}
                    </div>
                    <Badge className="rounded-sm bg-muted font-mono text-[10px] text-savings hover:bg-muted">
                      Saves {formatUsd(b.totalSavings)}/mo
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{line.reason}</p>
                </CardHeader>
                <CardContent className="px-0 pb-4 pt-4">
                  <ModelComparison
                    options={line.topThreeModels}
                    lineLabel={line.label}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="rounded-sm border-border bg-muted text-foreground">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">
                Want to estimate your own LLM costs?
              </h2>
              <p className="text-sm text-muted-foreground">
                Enter your endpoints, traffic, and token sizes to compare costs across 18 models. No signup required.
              </p>
            </div>
            <Link
  href="/"
  className="inline-flex h-11 shrink-0 items-center justify-center rounded-sm bg-primary px-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
>
  Run your free audit
  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
</Link>
          </CardContent>
        </Card>
      </main>

      <footer className="mt-10 border-t border-border bg-background">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-center text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <p>Provider list prices checked Dec 16, 2026. Actual bills vary with prompt sizes and traffic.</p>
          <p>Meterline is a fictional company created for the Credex Round 1 assignment.</p>
        </div>
      </footer>
    </div>
  );
}