"use client";

import { formatUsd, type WorkloadCostReport } from "@/lib/cost-engine";

const HIGH_METER_THRESHOLD = 60;

interface LiveMeterProps {
  report: WorkloadCostReport | null;
  isStale: boolean;
}

export function LiveMeter({ report, isStale }: LiveMeterProps) {
  const savingsRatio =
    report && report.totalBaselineMonthly > 0
      ? report.totalMonthlySavings / report.totalBaselineMonthly
      : 0;
  const meterValue = report
    ? Math.min(100, Math.max(0, savingsRatio * 100))
    : 50;
  const needleAngle = meterValue * 1.8 - 90;
  const isHighSavingsOpportunity =
    report !== null && !isStale && meterValue >= HIGH_METER_THRESHOLD;
  const status = !report ? "STANDBY" : isStale ? "STALE" : "READING";
  const costLabel =
    report && report.totalMonthlySavings < 0
      ? "QUALITY TARGET"
      : "OPTIMIZED";

  return (
    <aside
      aria-label={
        report
          ? `Live monthly meter: current ${formatUsd(report.totalBaselineMonthly)} per month, ${costLabel.toLowerCase()} cost ${formatUsd(report.totalOptimizedMonthly)} per month`
          : "Live monthly meter. No spend estimate yet."
      }
      className={`border border-border bg-card p-5 sm:p-6${isHighSavingsOpportunity ? " monthly-meter-burning" : ""}`}
    >
      <div className="flex items-center justify-between gap-3 font-mono text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground">
        <span>LIVE METER / MONTHLY</span>
        <span>{status}</span>
      </div>

      <svg
        aria-hidden="true"
        className="mt-1 block w-full"
        viewBox="0 0 300 164"
      >
        <path
          d="M48 145 A102 102 0 0 1 252 145"
          fill="none"
          pathLength="100"
          stroke="var(--rule)"
          strokeWidth="14"
        />
        <path
          className={`live-meter-arc${isHighSavingsOpportunity ? " live-meter-arc-burning" : ""}`}
          d="M48 145 A102 102 0 0 1 252 145"
          fill="none"
          pathLength="100"
          stroke="var(--burn)"
          strokeDasharray={report ? `${meterValue} 100` : "46 100"}
          strokeDashoffset={report ? 0 : -27}
          strokeLinecap="butt"
          strokeWidth="14"
        />
        <g
          className="live-meter-needle"
          style={{ transform: `rotate(${needleAngle}deg)` }}
        >
          <path
            d="M150 145 L150 58"
            fill="none"
            stroke="var(--burn)"
            strokeWidth="2"
          />
        </g>
        <circle cx="150" cy="145" r="6" fill="var(--burn)" />
      </svg>

      {report ? (
        <div className="grid grid-cols-2 gap-3 border-t border-dashed border-border pt-3">
          <div>
            <p className="font-mono text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground">
              CURRENT
            </p>
            <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
              {formatUsd(report.totalBaselineMonthly)}
              <span className="ml-0.5 text-[0.65rem] text-muted-foreground">/mo</span>
            </p>
          </div>
          <div>
            <p className="font-mono text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground">
              {costLabel}
            </p>
            <p className={`mt-1 font-mono text-sm font-medium tabular-nums ${report.totalMonthlySavings < 0 ? "text-burn" : "text-savings"}`}>
              {formatUsd(report.totalOptimizedMonthly)}
              <span className="ml-0.5 text-[0.65rem] text-muted-foreground">/mo</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="border-t border-dashed border-border pt-3">
          <p className="font-mono text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground">
            AWAITING CALCULATION
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            No spend estimate yet.
          </p>
        </div>
      )}
    </aside>
  );
}
