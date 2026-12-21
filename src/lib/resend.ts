import { Resend } from "resend";
import { WorkloadCostReport, formatUsd } from "@/lib/cost-engine";
import { escapeHtml } from "@/lib/report-schema";

export interface SendReportEmailResult {
  sent: boolean;
  reason?: "not_configured" | "provider_error";
}

export async function sendReportEmail(params: {
  to: string;
  publicUrl: string;
  reportType: "full_report" | "price_drop_alert";
  report: WorkloadCostReport;
}): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    return { sent: false, reason: "not_configured" };
  }

  const resend = new Resend(apiKey);
  const annual = formatUsd(params.report.totalAnnualSavings);
  const monthly = formatUsd(params.report.totalMonthlySavings);
  const current = formatUsd(params.report.totalBaselineMonthly);
  const optimized = formatUsd(params.report.totalOptimizedMonthly);
  const lineCount = params.report.lines.length;
  const isPriceAlert = params.reportType === "price_drop_alert";
  const isHighSavings = params.report.savingsBand === "high_meterline_cta";
  const hasNetCostIncrease = params.report.totalMonthlySavings < 0;

  const subject = isPriceAlert
    ? "Your BurnCheck stack snapshot (+ price-drop alerts)"
    : hasNetCostIncrease
      ? "Your BurnCheck report: quality-target estimate"
      : `Your BurnCheck report: ${annual}/yr in potential LLM savings`;

  const headlineText = isPriceAlert
    ? "Your stack is already running efficiently."
    : hasNetCostIncrease
      ? `Meeting your selected model quality requirements adds ${formatUsd(Math.abs(params.report.totalAnnualSavings))}/year.`
    : `We found ${annual}/year in potential LLM API savings.`;

  const bodyLead = isPriceAlert
    ? `Your current setup runs around ${current}/month with under $50/month in savings left. We saved your snapshot and logged your stack for future price-drop alerts.`
    : hasNetCostIncrease
      ? `Based on ${lineCount} workload ${lineCount === 1 ? "line" : "lines"}, honoring the selected quality requirements increases estimated spend by ${formatUsd(Math.abs(params.report.totalMonthlySavings))}/month after modeled savings levers.`
    : `Based on ${lineCount} workload ${lineCount === 1 ? "line" : "lines"}, your spend could drop from ${current}/month to ${optimized}/month — saving ${monthly}/month (${annual}/year) without double-counting.`;

  const highSavingsBlockText = isHighSavings
    ? "\n\nHigh-impact workload: Reply directly to this email if you'd like a 15-minute Meterline walkthrough on committed-use API capacity and automatic model routing."
    : "";

  const text = [
    headlineText,
    "",
    bodyLead,
    "",
    `View & share your report (email and company name are stripped from the public URL):`,
    params.publicUrl,
    highSavingsBlockText,
    "",
    "— BurnCheck by Meterline",
  ]
    .join("\n")
    .trim();

  const safeUrl = escapeHtml(params.publicUrl);
  const safeHeadline = escapeHtml(headlineText);
  const safeLead = escapeHtml(bodyLead);
  const safeCurrent = escapeHtml(current);
  const safeOptimized = escapeHtml(optimized);
  const safeAnnual = escapeHtml(
    hasNetCostIncrease
      ? formatUsd(Math.abs(params.report.totalAnnualSavings))
      : annual
  );
  const annualLabel = hasNetCostIncrease ? "Annual Cost Increase" : "Annual Savings";

  const highSavingsHtml = isHighSavings
    ? `<p style="margin:20px 0 0;padding:12px 16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;color:#065f46;font-size:14px;"><strong>Estimated savings with Meterline:</strong> Reply to this email if you&apos;d like a 15-minute review of committed-capacity pricing and routing.</p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
      <p style="margin:0 0 12px;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#047857;">BurnCheck by Meterline</p>
      <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#020617;">${safeHeadline}</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#334155;">${safeLead}</p>

      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 22px;background:#f8fafc;border-radius:8px;">
        <tr>
          <td style="padding:12px 16px;font-size:12px;color:#475569;">Current / mo<br/><strong style="font-size:17px;color:#0f172a;">${safeCurrent}</strong></td>
          <td style="padding:12px 16px;font-size:12px;color:#475569;">Optimized / mo<br/><strong style="font-size:17px;color:#0f172a;">${safeOptimized}</strong></td>
          <td style="padding:12px 16px;font-size:12px;color:#065f46;">${annualLabel}<br/><strong style="font-size:17px;color:#047857;">${safeAnnual}</strong></td>
        </tr>
      </table>

      <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">View shareable report &rarr;</a>

      ${highSavingsHtml}

      <p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#64748b;">
        Privacy note: Your email address and company name are stripped from the public URL (${safeUrl}). Only models, volumes, and calculated savings appear publicly.
      </p>
    </div>
  </body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      text,
      html,
    });

    if (error) {
      console.error("[resend] Email send error:", error.message);
      return { sent: false, reason: "provider_error" };
    }

    return { sent: true };
  } catch (err) {
    console.error("[resend] Unexpected email error:", err);
    return { sent: false, reason: "provider_error" };
  }
}