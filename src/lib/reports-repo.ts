import { randomBytes } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { WorkloadCostReport } from "@/lib/cost-engine";
import {
  PUBLIC_REPORT_ID_REGEX,
  PublicReportRecord,
} from "@/lib/report-schema";
import { WorkloadLine } from "@/types/workload";

export function generatePublicReportId(): string {
  return randomBytes(9).toString("base64url"); // 12 URL-safe chars, 72 bits entropy
}

interface SaveReportDbInput {
  id: string;
  email: string;
  companyName: string | null;
  role: string | null;
  spendBand: string | null;
  reportType: "full_report" | "price_drop_alert";
  wantsCall: boolean;
  workloadLines: WorkloadLine[];
  report: WorkloadCostReport;
}

export async function insertSavedReport(
  input: SaveReportDbInput
): Promise<{ ok: true; id: string } | { ok: false; reason: "db_not_configured" | "db_error" }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, reason: "db_not_configured" };
  }

  const { error } = await supabase.from("reports").insert({
    id: input.id,
    email: input.email.toLowerCase(),
    company_name: input.companyName || null,
    role: input.role || null,
    spend_band: input.spendBand || null,
    report_type: input.reportType,
    wants_call: input.wantsCall,
    savings_band: input.report.savingsBand,
    total_baseline_monthly: Number(input.report.totalBaselineMonthly.toFixed(2)),
    total_optimized_monthly: Number(input.report.totalOptimizedMonthly.toFixed(2)),
    total_monthly_savings: Number(input.report.totalMonthlySavings.toFixed(2)),
    total_annual_savings: Number(input.report.totalAnnualSavings.toFixed(2)),
    workload_lines_json: input.workloadLines,
    report_json: input.report,
  });

  if (error) {
    console.error("[reports-repo] Insert failed:", error.message);
    return { ok: false, reason: "db_error" };
  }

  return { ok: true, id: input.id };
}

export async function markReportEmailSent(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const { error } = await supabase
    .from("reports")
    .update({ email_sent: true })
    .eq("id", id);

  if (error) {
    console.error("[reports-repo] Failed to update email_sent:", error.message);
  }
}

/**
 * Fetches strictly non-PII fields for public shareable URLs and OG cards.
 * email, company_name, role, and spend_band are intentionally excluded from SELECT.
 */
export async function getPublicReportById(
  id: string
): Promise<PublicReportRecord | null> {
  if (!PUBLIC_REPORT_ID_REGEX.test(id)) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, created_at, report_type, savings_band, total_baseline_monthly, total_optimized_monthly, total_monthly_savings, total_annual_savings, workload_lines_json, report_json"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[reports-repo] Public fetch failed:", error.message);
    return null;
  }

  if (!data) {
    return null;
  }

  const workloadLines = Array.isArray(data.workload_lines_json)
    ? (data.workload_lines_json as WorkloadLine[])
    : [];

  return {
    id: data.id,
    createdAt: data.created_at,
    reportType: data.report_type,
    savingsBand: data.savings_band,
    totalBaselineMonthly: Number(data.total_baseline_monthly),
    totalOptimizedMonthly: Number(data.total_optimized_monthly),
    totalMonthlySavings: Number(data.total_monthly_savings),
    totalAnnualSavings: Number(data.total_annual_savings),
    workloadLineCount: workloadLines.length,
    workloadLines,
    report: data.report_json as WorkloadCostReport,
  };
}