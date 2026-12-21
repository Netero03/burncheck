"use client";

import React from "react";
import { ExternalLink } from "lucide-react";
import { ModelOptionSummary, formatUsd } from "@/lib/cost-engine";
import { Badge } from "@/components/ui/badge";

interface ModelComparisonProps {
  options: ModelOptionSummary[];
  lineLabel: string;
}

const TIER_LABEL: Record<1 | 2 | 3, string> = {
  1: "Tier 1 · Frontier",
  2: "Tier 2 · Mid-Tier",
  3: "Tier 3 · Efficient",
};

export function ModelComparison({ options, lineLabel }: ModelComparisonProps) {
  if (options.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-foreground">
        Model options
      </h4>

      <div className="overflow-x-auto border-y border-border">
        <table
          className="w-full min-w-[680px] border-collapse text-left text-sm"
          aria-label={`Top ${options.length} model options for ${lineLabel}`}
        >
          <caption className="sr-only">
            Comparison of top {options.length} eligible models by list price,
            quality tier, and trade-offs for {lineLabel}
          </caption>
          <thead className="bg-muted font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-3 font-semibold">
                Model &amp; Provider
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Quality Tier
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                $/1M (IN/OUT)
              </th>
              <th scope="col" title="Estimated monthly cost before workload savings" className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                <span className="block">Base est. / mo</span>
                <span className="block text-[9px] font-normal normal-case tracking-normal">
                  Before savings
                </span>
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                Savings / added cost
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Trade-off
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {options.map((option) => (
              <tr
                key={option.modelId}
                className={
                  option.isRecommended ? "bg-muted" : "bg-card"
                }
              >
                <td className="px-3 py-3 align-top">
                  <div className="space-y-1.5">
                    <a
                      href={option.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 font-mono text-xs font-medium text-foreground underline decoration-border underline-offset-2 hover:text-savings"
                    >
                      {option.name}
                      <ExternalLink
                        className="h-3 w-3 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </a>
                    <div className="flex min-h-5 flex-wrap items-center gap-1.5">
                      {option.isRecommended && (
                        <Badge
                          variant="secondary"
                          className="h-5 rounded-sm border-border bg-muted px-1.5 text-[10px] font-medium text-foreground"
                        >
                          Recommended
                        </Badge>
                      )}
                      {option.isCurrent && (
                        <Badge
                          variant="outline"
                          className="h-5 rounded-sm border-border px-1.5 text-[10px] font-medium text-muted-foreground"
                        >
                          Current
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    {option.providerLabel}
                  </p>
                </td>

                <td className="px-3 py-3 align-top">
                  <span className="inline-flex whitespace-nowrap border border-border bg-muted px-2 py-0.5 font-mono text-[10px] font-medium text-foreground">
                    {TIER_LABEL[option.tier]}
                  </span>
                </td>

                <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                  ${option.inputPricePer1M.toFixed(2)} / $
                  {option.outputPricePer1M.toFixed(2)}
                </td>

                <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono text-xs font-semibold tabular-nums text-foreground">
                  {formatUsd(option.listMonthlyCost)}
                </td>

                <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono text-xs tabular-nums">
                  {option.savingsVsCurrent >= 0.005 ? (
                    <span className="font-semibold text-savings">
                      -{formatUsd(option.savingsVsCurrent)}
                    </span>
                  ) : option.savingsVsCurrent <= -0.005 ? (
                    <span className="font-semibold text-burn">
                      +{formatUsd(Math.abs(option.savingsVsCurrent))}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">$0</span>
                  )}
                </td>

                <td className="max-w-xs px-3 py-3 align-top text-xs leading-relaxed text-muted-foreground">
                  {option.tradeOffNote}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}