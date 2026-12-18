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
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
        Top {options.length} Eligible Model Options
      </h4>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table
          className="w-full min-w-[680px] border-collapse text-left text-sm"
          aria-label={`Top ${options.length} model options for ${lineLabel}`}
        >
          <caption className="sr-only">
            Comparison of top {options.length} eligible models by list price,
            quality tier, and trade-offs for {lineLabel}
          </caption>
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Model &amp; Provider
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Quality Tier
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                List Price / 1M
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Est. Monthly
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Savings vs Current
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Trade-off
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {options.map((option) => (
              <tr
                key={option.modelId}
                className={
                  option.isRecommended ? "bg-emerald-50/50" : "bg-white"
                }
              >
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={option.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-800 hover:decoration-emerald-600"
                    >
                      {option.name}
                      <ExternalLink
                        className="h-3 w-3 text-slate-500"
                        aria-hidden="true"
                      />
                    </a>
                    {option.isRecommended && (
                      <Badge className="bg-emerald-700 text-[11px] font-medium text-white hover:bg-emerald-700">
                        Recommended
                      </Badge>
                    )}
                    {option.isCurrent && (
                      <Badge
                        variant="outline"
                        className="border-slate-400 text-[11px] font-medium text-slate-800"
                      >
                        Current
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {option.providerLabel}
                  </p>
                </td>

                <td className="px-4 py-3 align-top">
                  <span className="inline-flex whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800">
                    {TIER_LABEL[option.tier]}
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right align-top tabular-nums text-slate-700">
                  ${option.inputPricePer1M.toFixed(2)} / $
                  {option.outputPricePer1M.toFixed(2)}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right align-top font-semibold tabular-nums text-slate-900">
                  {formatUsd(option.listMonthlyCost)}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right align-top tabular-nums">
                  {option.savingsVsCurrent >= 0.005 ? (
                    <span className="font-semibold text-emerald-800">
                      -{formatUsd(option.savingsVsCurrent)}
                    </span>
                  ) : (
                    <span className="text-slate-600">$0</span>
                  )}
                </td>

                <td className="max-w-xs px-4 py-3 align-top text-xs leading-relaxed text-slate-700">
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