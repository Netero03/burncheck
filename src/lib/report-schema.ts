import { z } from "zod";
import { MODEL_CATALOG } from "@/data/models";
import { WorkloadCostReport } from "@/lib/cost-engine";
import { WorkloadLine, WorkloadLineSchema } from "@/types/workload";

export const PUBLIC_REPORT_ID_REGEX = /^[A-Za-z0-9_-]{8,32}$/;

export const SPEND_BAND_OPTIONS = [
  "Under $500/mo",
  "$500 – $2,000/mo",
  "$2,000 – $10,000/mo",
  "$10,000 – $50,000/mo",
  "$50,000+/mo",
  "Prefer not to say",
] as const;

export const SaveReportRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address."),
  companyName: z.string().trim().max(120, "Company name is too long.").optional().default(""),
  role: z.string().trim().max(120, "Role is too long.").optional().default(""),
  spendBand: z
    .union([z.enum(SPEND_BAND_OPTIONS), z.literal("")])
    .optional()
    .default(""),
  wantsCall: z.boolean().optional().default(false),
  // Honeypot field — real users leave this empty
  website: z.string().max(200).optional().default(""),
  lines: z.array(WorkloadLineSchema).min(1).max(10),
});

export type SaveReportRequest = z.infer<typeof SaveReportRequestSchema>;

/** Public representation returned to /report/[id] and Open Graph cards — zero PII. */
export interface PublicReportRecord {
  id: string;
  createdAt: string;
  reportType: "full_report" | "price_drop_alert";
  savingsBand: WorkloadCostReport["savingsBand"];
  totalBaselineMonthly: number;
  totalOptimizedMonthly: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  workloadLineCount: number;
  workloadLines: WorkloadLine[];
  report: WorkloadCostReport;
}

/** Verifies every modelId exists in our catalog and matches its provider. */
export function validateWorkloadLinesAgainstCatalog(
  lines: WorkloadLine[]
): { ok: true } | { ok: false; message: string } {
  for (const line of lines) {
    const model = MODEL_CATALOG.find((m) => m.id === line.modelId);
    if (!model) {
      return {
        ok: false,
        message: `Unrecognized model "${line.modelId}". Please reselect your model and try again.`,
      };
    }
    if (model.provider !== line.provider) {
      return {
        ok: false,
        message: `Provider "${line.provider}" does not match model "${line.modelId}".`,
      };
    }
  }
  return { ok: true };
}

export function getAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}