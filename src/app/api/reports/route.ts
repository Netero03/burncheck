import { NextResponse } from "next/server";
import { calculateWorkloadReport } from "@/lib/cost-engine";
import { checkIpRateLimit, getHashedClientIp } from "@/lib/rate-limit";
import {
  SaveReportRequestSchema,
  getAppUrl,
  validateWorkloadLinesAgainstCatalog,
} from "@/lib/report-schema";
import {
  generatePublicReportId,
  insertSavedReport,
  markReportEmailSent,
} from "@/lib/reports-repo";
import { sendReportEmail } from "@/lib/resend";

export const runtime = "nodejs";

const REPORTS_RATE_LIMIT_MAX_PER_HOUR = 10;
const REPORTS_RATE_LIMIT_WINDOW_SECONDS = 3600;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message || "Please check your form details.";
    return NextResponse.json(
      { ok: false, message: firstError },
      { status: 400 }
    );
  }

  // Silent honeypot rejection against automated lead-form bots
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { ok: false, message: "Submission rejected." },
      { status: 400 }
    );
  }

  // Separate bucket key ("reports:...") isolates lead saves from AI intake limit
  const ipHash = getHashedClientIp(req);
  const rateCheck = await checkIpRateLimit(
    `reports:${ipHash}`,
    REPORTS_RATE_LIMIT_MAX_PER_HOUR,
    REPORTS_RATE_LIMIT_WINDOW_SECONDS
  );
  if (!rateCheck.allowed) {
    const isUnavailable = rateCheck.reason === "guard_unavailable";
    return NextResponse.json(
      {
        ok: false,
        message: isUnavailable
          ? "Report saving is temporarily unavailable. Please try again in a moment."
          : "Too many saved reports from this network (10/hour limit). Please try again later.",
      },
      { status: isUnavailable ? 503 : 429 }
    );
  }

  const catalogCheck = validateWorkloadLinesAgainstCatalog(parsed.data.lines);
  if (!catalogCheck.ok) {
    return NextResponse.json(
      { ok: false, message: catalogCheck.message },
      { status: 400 }
    );
  }

  // Recompute deterministically on the server so public URLs & OG images cannot be spoofed
  const computedReport = calculateWorkloadReport(parsed.data.lines);
  const reportType =
    computedReport.savingsBand === "low_already_efficient"
      ? "price_drop_alert"
      : "full_report";

  const reportId = generatePublicReportId();
  const saved = await insertSavedReport({
    id: reportId,
    email: parsed.data.email,
    companyName: parsed.data.companyName || null,
    role: parsed.data.role || null,
    spendBand: parsed.data.spendBand || null,
    reportType,
    wantsCall: parsed.data.wantsCall,
    workloadLines: parsed.data.lines,
    report: computedReport,
  });

  if (!saved.ok) {
    return NextResponse.json(
      {
        ok: false,
        message:
          saved.reason === "db_not_configured"
            ? "Database storage is not configured on this server yet."
            : "We couldn't save your report right now. Please try again.",
      },
      { status: 503 }
    );
  }

  const publicUrl = `${getAppUrl()}/report/${saved.id}`;
  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    publicUrl,
    reportType,
    report: computedReport,
  });

  if (emailResult.sent) {
    await markReportEmailSent(saved.id);
  }

  return NextResponse.json(
    {
      ok: true,
      id: saved.id,
      publicUrl,
      reportType,
      emailSent: emailResult.sent,
      emailNote: emailResult.sent
        ? undefined
        : "Your shareable link is live below, though email delivery isn't configured or temporarily failed.",
    },
    { status: 201 }
  );
}