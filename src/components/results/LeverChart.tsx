"use client";

import React from "react";
import { WorkloadCostReport, formatUsd } from "@/lib/cost-engine";
import { AnimatedMoney } from "@/components/results/AnimatedMoney";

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
      subtitle: "Cheapest eligible model for this task",
      amount: leverTotals.downgrade,
      barClassName: "bg-savings",
    },
    {
      key: "caching",
      label: "2. Prompt Caching",
      subtitle: "Applies to repeated prompt prefixes",
      amount: leverTotals.caching,
      barClassName: "bg-savings",
    },
    {
      key: "batch",
      label: "3. Batch Pricing (24h async)",
      subtitle: "24-hour asynchronous pricing",
      amount: leverTotals.batch,
      barClassName: "bg-savings",
    },
    {
      key: "routing",
      label: "4. Routing",
      subtitle: "Routes easy requests to a smaller model",
      amount: leverTotals.routing,
      barClassName: "bg-savings",
    },
    {
      key: "committedCapacity",
      label: "5. Meterline Committed Capacity (20%)",
      subtitle: "20% discount on the remaining spend",
      amount: leverTotals.committedCapacity,
      barClassName: "bg-burn",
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
          const addsCost = item.amount <= -0.005;
          const pctOfBaseline =
            safeBaseline > 0 ? (item.amount / safeBaseline) * 100 : 0;
          const barWidth = isApplicable
            ? Math.min(100, Math.max(2, pctOfBaseline))
            : 0;

          return (
            <div
              key={item.key}
              role="listitem"
              className={`space-y-1.5 border-b border-dotted border-border py-3 ${isApplicable ? "" : "opacity-70"}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">
                    {item.label}
                  </span>
                  {item.badgeText && (
                    <span className="rounded-sm bg-muted px-2 py-0.5 font-mono text-[10px] font-semibold text-savings">
                      {item.badgeText}
                    </span>
                  )}
                </div>
                <span
                  className="hidden min-w-8 flex-1 border-b border-dotted border-border sm:block"
                  aria-hidden="true"
                />

                {isApplicable ? (
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    <AnimatedMoney amount={item.amount} />/mo{" "}
                    <span className="font-normal text-muted-foreground">
                      ({pctOfBaseline.toFixed(1)}%)
                    </span>
                  </span>
                ) : addsCost ? (
                  <span className="font-mono font-semibold tabular-nums text-burn">
                    Adds {formatUsd(Math.abs(item.amount))}/mo
                  </span>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground">
                    No savings
                  </span>
                )}
              </div>

              <div
                className="h-1.5 w-full overflow-hidden bg-muted"
                role="progressbar"
                aria-label={`${item.label} ${addsCost ? "cost" : "savings"}`}
                aria-valuenow={isApplicable ? Math.round(pctOfBaseline) : 0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={
                  isApplicable
                    ? `${formatUsd(item.amount)} per month, ${pctOfBaseline.toFixed(1)} percent of baseline spend`
                    : addsCost
                      ? `Adds ${formatUsd(Math.abs(item.amount))} per month`
                      : "Not applicable, zero savings"
                }
              >
                {isApplicable && (
                  <div
                    className={`h-full transition-all duration-500 ${item.barClassName}`}
                    style={{ width: `${barWidth}%` }}
                  />
                )}
              </div>

              <p className="text-xs text-muted-foreground">{item.subtitle}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
        <span className="font-medium text-muted-foreground">
          {totalSavings < 0 ? "Net additional cost" : "Net savings"}, applied in order
        </span>
        <span className={`font-mono font-bold tabular-nums ${totalSavings < 0 ? "text-burn" : "text-savings"}`}>
          {formatUsd(Math.abs(totalSavings))}/mo ({Math.abs(totalPct).toFixed(1)}% of baseline)
        </span>
      </div>
    </div>
  );
}