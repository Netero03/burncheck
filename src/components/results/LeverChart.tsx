"use client";

import React from "react";
import { WorkloadCostReport, formatUsd } from "@/lib/cost-engine";

interface LeverChartProps {
  leverTotals: WorkloadCostReport["leverTotals"];
  baselineMonthly: number;
}

interface LeverBarItem {
  key: string;
  label: string;
  subtitle: string;
  amount: number;
  barClassName: string;
  badgeText?: string;
}

export function LeverChart({ leverTotals, baselineMonthly }: LeverChartProps) {
  const safeBaseline = baselineMonthly > 0 ? baselineMonthly : 0;

  const items: LeverBarItem[] = [
    {
      key: "downgrade",
      label: "1. Model Downgrade",
      subtitle: "Cheapest model meeting your task's quality tier",
      amount: leverTotals.downgrade,
      barClassName: "bg-slate-800",
    },
    {
      key: "caching",
      label: "2. Prompt Caching",
      subtitle: "Repeated prefix reads on the recommended model",
      amount: leverTotals.caching,
      barClassName: "bg-sky-700",
    },
    {
      key: "batch",
      label: "3. Batch Pricing (24h async)",
      subtitle: "Async discount applied to remaining post-cache spend",
      amount: leverTotals.batch,
      barClassName: "bg-indigo-700",
    },
    {
      key: "routing",
      label: "4. Smart Routing",
      subtitle: "Simple requests shifted to a smaller Tier 3 model",
      amount: leverTotals.routing,
      barClassName: "bg-teal-700",
    },
    {
      key: "committedCapacity",
      label: "5. Meterline Committed Capacity (20%)",
      subtitle: "Flat 20% discount applied last on remaining spend",
      amount: leverTotals.committedCapacity,
      barClassName: "bg-emerald-700",
      badgeText: "Meterline",
    },
  ];

  const totalSavings = items.reduce((sum, item) => sum + item.amount, 0);
  const totalPct = safeBaseline > 0 ? (totalSavings / safeBaseline) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="space-y-3.5" role="list" aria-label="Savings contribution by optimization lever">
        {items.map((item) => {
          const isApplicable = item.amount >= 0.005;
          const pctOfBaseline =
            safeBaseline > 0 ? (item.amount / safeBaseline) * 100 : 0;
          const barWidth = isApplicable
            ? Math.min(100, Math.max(2, pctOfBaseline))
            : 0;

          return (
            <div
              key={item.key}
              role="listitem"
              className={`space-y-1.5 ${isApplicable ? "" : "opacity-70"}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-900">
                    {item.label}
                  </span>
                  {item.badgeText && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                      {item.badgeText}
                    </span>
                  )}
                </div>

                {isApplicable ? (
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatUsd(item.amount)}/mo{" "}
                    <span className="font-normal text-slate-600">
                      ({pctOfBaseline.toFixed(1)}%)
                    </span>
                  </span>
                ) : (
                  <span className="text-xs font-medium text-slate-600">
                    Not applicable ($0)
                  </span>
                )}
              </div>

              <div
                className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${item.label} savings`}
                aria-valuenow={Math.round(pctOfBaseline)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={
                  isApplicable
                    ? `${formatUsd(item.amount)} per month, ${pctOfBaseline.toFixed(1)} percent of baseline spend`
                    : "Not applicable, zero savings"
                }
              >
                {isApplicable && (
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${item.barClassName}`}
                    style={{ width: `${barWidth}%` }}
                  />
                )}
              </div>

              <p className="text-xs text-slate-600">{item.subtitle}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-sm">
        <span className="font-medium text-slate-700">
          Combined sequential savings (zero double-counting)
        </span>
        <span className="font-bold tabular-nums text-emerald-800">
          {formatUsd(totalSavings)}/mo ({totalPct.toFixed(1)}% of baseline)
        </span>
      </div>
    </div>
  );
}