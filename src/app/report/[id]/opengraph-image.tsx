import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/cost-engine";
import { getPublicReportById } from "@/lib/reports-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "BurnCheck LLM Cost Optimization Report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#020617",
            color: "#ffffff",
            fontFamily: "sans-serif",
            padding: "64px",
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 800, color: "#34d399" }}>
            BurnCheck by Meterline
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", marginTop: 20 }}>
            LLM API Cost Optimization Report
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const isLow = record.savingsBand === "low_already_efficient";
  const hasNetCostIncrease = record.totalMonthlySavings < 0;
  const pct =
    record.totalBaselineMonthly > 0
      ? (Math.abs(record.totalMonthlySavings / record.totalBaselineMonthly) * 100).toFixed(0)
      : "0";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#020617",
          color: "#ffffff",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: "#10b981",
                color: "#020617",
                fontSize: 26,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 14,
              }}
            >
              B
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, color: "#f8fafc" }}>
              BurnCheck
            </div>
            <div style={{ fontSize: 22, color: "#94a3b8", marginLeft: 12 }}>
              by Meterline
            </div>
          </div>

          <div
            style={{
              fontSize: 20,
              color: "#6ee7b7",
              backgroundColor: "#064e3b",
              padding: "10px 20px",
              borderRadius: 999,
              fontWeight: 600,
            }}
          >
            {record.workloadLineCount}{" "}
            {record.workloadLineCount === 1 ? "workload" : "workloads"} audited
          </div>
        </div>

        {/* Main headline figure */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 24,
              color: "#94a3b8",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              fontWeight: 600,
            }}
          >
            {isLow
              ? "Stack Efficiency Audit"
              : hasNetCostIncrease
                ? "Annual Cost to Meet Quality Requirements"
                : "Potential Annual LLM Savings"}
          </div>
          <div
            style={{
              fontSize: isLow ? 78 : 104,
              fontWeight: 800,
              color: "#34d399",
              marginTop: 12,
              lineHeight: 1.05,
            }}
          >
            {isLow
              ? "Already Efficient"
              : `${formatUsd(Math.abs(record.totalAnnualSavings))}/yr`}
          </div>
          <div style={{ fontSize: 30, color: "#e2e8f0", marginTop: 16 }}>
            {isLow
              ? `Under $50/mo left to optimize on a ${formatUsd(record.totalBaselineMonthly)}/mo stack`
              : hasNetCostIncrease
                ? `Adds ${formatUsd(Math.abs(record.totalMonthlySavings))}/mo (${pct}% above current spend)`
                : `${formatUsd(record.totalMonthlySavings)}/mo saved (${pct}% lower bill)`}
          </div>
        </div>

        {/* Bottom metrics strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1e293b",
            paddingTop: 28,
            width: "100%",
          }}
        >
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", flexDirection: "column", marginRight: 56 }}>
              <div style={{ fontSize: 18, color: "#94a3b8" }}>Current / month</div>
              <div style={{ fontSize: 34, fontWeight: 700, color: "#f8fafc", marginTop: 4 }}>
                {formatUsd(record.totalBaselineMonthly)}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 18, color: "#94a3b8" }}>
                {hasNetCostIncrease ? "Quality target / month" : "Optimized / month"}
              </div>
              <div style={{ fontSize: 34, fontWeight: 700, color: "#34d399", marginTop: 4 }}>
                {formatUsd(record.totalOptimizedMonthly)}
              </div>
            </div>
          </div>

          <div style={{ fontSize: 22, color: "#cbd5e1", fontWeight: 600 }}>
            Audit your LLM stack free &rarr;
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}