import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck, TrendingDown } from "lucide-react";
import { LeverChart } from "@/components/results/LeverChart";
import { ModelComparison } from "@/components/results/ModelComparison";
import { formatUsd } from "@/lib/cost-engine";
import { getAppUrl } from "@/lib/report-schema";
import { getPublicReportById } from "@/lib/reports-repo";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
  const pct =
    record.totalBaselineMonthly > 0
      ? ((record.totalMonthlySavings / record.totalBaselineMonthly) * 100).toFixed(0)
      : "0";

  const title = isLow
    ? `Already efficient LLM stack (${formatUsd(record.totalBaselineMonthly)}/mo) — BurnCheck`
    : `${formatUsd(record.totalAnnualSavings)}/yr potential LLM savings (${pct}% lower) — BurnCheck`;

  const description = isLow
    ? `Audited ${record.workloadLineCount} workload ${record.workloadLineCount === 1 ? "line" : "lines"} on BurnCheck. Under $50/month left to optimize. Run a free audit on your own LLM stack.`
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
  const createdDate = new Date(record.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const shareText = encodeURIComponent(
    isLow
      ? `Just audited our LLM API stack on BurnCheck — turns out we're already running efficiently!`
      : `Just ran a deterministic LLM API audit on BurnCheck: ${formatUsd(report.totalAnnualSavings)}/yr in potential savings across ${record.workloadLineCount} workload ${record.workloadLineCount === 1 ? "line" : "lines"}.`
  );
  const shareUrl = encodeURIComponent(`${getAppUrl()}/report/${record.id}`);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/60 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-sm font-bold text-emerald-400">
              B
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-950">
              BurnCheck
            </span>
            <span className="hidden text-xs font-medium text-slate-600 sm:inline">
              by Meterline
            </span>
          </Link>

          <Link
  href="/"
  className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
>
  Audit your own stack
  <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
</Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Public metadata header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Public snapshot · Email &amp; company stripped · Generated {createdDate}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              {isLow
                ? "LLM Stack Audit: Already Efficient"
                : `${formatUsd(report.totalAnnualSavings)}/yr in Potential LLM Savings`}
            </h1>
          </div>

          <a
  href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
  target="_blank"
  rel="noopener noreferrer"
  className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium whitespace-nowrap text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
>
  Share on X
</a>
        </div>

        {/* Headline KPI strip */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-slate-200 bg-white">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Current Monthly Spend
              </CardDescription>
              <CardTitle className="text-3xl font-bold tabular-nums text-slate-950">
                {formatUsd(report.totalBaselineMonthly)}
                <span className="ml-1 text-base font-medium text-slate-600">/mo</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600">
              {formatUsd(report.totalBaselineMonthly * 12)}/year at list prices
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Optimized Monthly Spend
              </CardDescription>
              <CardTitle className="text-3xl font-bold tabular-nums text-slate-950">
                {formatUsd(report.totalOptimizedMonthly)}
                <span className="ml-1 text-base font-medium text-slate-600">/mo</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600">
              {formatUsd(report.totalOptimizedWithoutMeterlineMonthly)}/mo before Meterline&apos;s 20% discount
            </CardContent>
          </Card>

          <Card className="border-emerald-300 bg-emerald-50">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-900">
                {isLow ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Annual Savings
              </CardDescription>
              <CardTitle className="text-3xl font-bold tabular-nums text-emerald-950">
                {formatUsd(report.totalAnnualSavings)}
                <span className="ml-1 text-base font-medium text-emerald-900">/yr</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs font-medium text-emerald-900">
              {formatUsd(report.totalMonthlySavings)}/mo saved ({reductionPct.toFixed(1)}% reduction)
            </CardContent>
          </Card>
        </div>

        {/* Lever breakdown */}
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Savings Breakdown by Lever</CardTitle>
            <CardDescription>
              Sequential calculation — caching and batch discounts run only on the recommended model.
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
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-950">
            Audited Workloads ({report.lines.length}{" "}
            {report.lines.length === 1 ? "line" : "lines"})
          </h2>

          {report.lines.map((line, index) => {
            const rawLine = record.workloadLines[index];
            const b = line.breakdown;

            return (
              <Card key={line.lineId} className="border-slate-200 bg-white">
                <CardHeader className="space-y-2 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{line.label}</CardTitle>
                      <p className="text-sm text-slate-700">
                        {line.currentModel.name} ({formatUsd(b.baselineCost)}/mo) &rarr;{" "}
                        <strong className="text-emerald-900">
                          {line.recommendedModel.name}
                        </strong>{" "}
                        ({formatUsd(b.finalCost)}/mo)
                      </p>
                      {rawLine && (
                        <p className="text-xs text-slate-600 tabular-nums">
                          {rawLine.requestsPerMonth.toLocaleString("en-US")} req/mo ·{" "}
                          {rawLine.avgInputTokens.toLocaleString("en-US")} in /{" "}
                          {rawLine.avgOutputTokens.toLocaleString("en-US")} out tokens ·{" "}
                          {rawLine.taskType.replace(/_/g, " ")}
                        </p>
                      )}
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-900 hover:bg-emerald-100">
                      Saves {formatUsd(b.totalSavings)}/mo
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-700">{line.reason}</p>
                </CardHeader>
                <CardContent className="pt-4">
                  <ModelComparison
                    options={line.topThreeModels}
                    lineLabel={line.label}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Growth-loop CTA card */}
        <Card className="border-slate-900 bg-slate-950 text-white">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">
                Wondering how much you&apos;re overpaying on LLM APIs?
              </h2>
              <p className="text-sm text-slate-300">
                Describe your workload in plain English and get a free deterministic breakdown across 18 models in under 60 seconds — no signup required.
              </p>
            </div>
            <Link
  href="/"
  className="inline-flex h-11 shrink-0 items-center justify-center rounded-md bg-emerald-500 px-6 text-sm font-semibold whitespace-nowrap text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
>
  Run your free audit
  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
</Link>
          </CardContent>
        </Card>
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-center text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <p>Deterministic pricing audit verified Dec 16, 2026.</p>
          <p>Meterline is a fictional company created for the Credex Round 1 assignment.</p>
        </div>
      </footer>
    </div>
  );
}