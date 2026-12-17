import { createHash } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

export const INTAKE_RATE_LIMIT_MAX_PER_HOUR = 10;
export const INTAKE_RATE_LIMIT_WINDOW_SECONDS = 3600;

// Worst-case cost reservation for one Gemini 3.5 Flash-Lite call ($0.30/1M in, $2.50/1M out):
// ~1,300 max input tokens ($0.00039) + 1,500 max output tokens ($0.00375) = $0.00414 <= $0.005
export const INTAKE_WORST_CASE_RESERVE_USD = 0.005;

// Local dev fallback only (never trusted across serverless instances in production)
const memoryIpBuckets = new Map<string, { windowStartMs: number; count: number }>();
const memoryDailySpend = new Map<string, number>();

export function getDailySpendCapUsd(): number {
  const parsed = Number(process.env.DAILY_LLM_SPEND_CAP_USD);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 5.0;
  }
  return Math.min(parsed, 5.0); // Hard code-level ceiling at $5.00/day
}

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getHashedClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const rawIp = forwarded ? forwarded.split(",")[0].trim() : realIp?.trim() || "unknown";
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) || "burncheck-dev";

  return createHash("sha256").update(`${salt}:${rawIp}`).digest("hex").slice(0, 32);
}

export interface GuardCheckResult {
  allowed: boolean;
  reason?: "rate_limited" | "daily_cap_reached" | "guard_unavailable";
}

export async function checkIpRateLimit(
  bucketKey: string,
  maxRequests: number = INTAKE_RATE_LIMIT_MAX_PER_HOUR,
  windowSeconds: number = INTAKE_RATE_LIMIT_WINDOW_SECONDS
): Promise<GuardCheckResult> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase.rpc("check_ip_rate_limit", {
      p_bucket_key: `intake:${bucketKey}`,
      p_max_requests: maxRequests,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error("[rate-limit] Supabase IP rate-limit error:", error.message);
      if (process.env.NODE_ENV === "production") {
        return { allowed: false, reason: "guard_unavailable" };
      }
      return { allowed: true };
    }

    const row = Array.isArray(data) ? data[0] : data;
    return row?.allowed ? { allowed: true } : { allowed: false, reason: "rate_limited" };
  }

  // In-memory fallback for local development when Supabase isn't connected
  if (process.env.NODE_ENV === "production") {
    console.error("[rate-limit] Supabase not configured in production; failing closed.");
    return { allowed: false, reason: "guard_unavailable" };
  }

  const nowMs = Date.now();
  const existing = memoryIpBuckets.get(bucketKey);
  if (!existing || nowMs - existing.windowStartMs > windowSeconds * 1000) {
    memoryIpBuckets.set(bucketKey, { windowStartMs: nowMs, count: 1 });
    return { allowed: true };
  }

  existing.count += 1;
  return existing.count <= maxRequests
    ? { allowed: true }
    : { allowed: false, reason: "rate_limited" };
}

export async function reserveDailyLlmBudget(
  usageDate: string = getUtcDateKey(),
  reserveUsd: number = INTAKE_WORST_CASE_RESERVE_USD
): Promise<GuardCheckResult> {
  const capUsd = getDailySpendCapUsd();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase.rpc("reserve_llm_budget", {
      p_usage_date: usageDate,
      p_reserve_usd: reserveUsd,
      p_cap_usd: capUsd,
    });

    if (error) {
      console.error("[budget] Supabase budget reserve error:", error.message);
      return { allowed: false, reason: "guard_unavailable" };
    }

    const row = Array.isArray(data) ? data[0] : data;
    return row?.allowed
      ? { allowed: true }
      : { allowed: false, reason: "daily_cap_reached" };
  }

  // In-memory fallback for local development only
  if (process.env.NODE_ENV === "production") {
    console.error("[budget] Supabase not configured in production; failing closed.");
    return { allowed: false, reason: "guard_unavailable" };
  }

  const current = memoryDailySpend.get(usageDate) ?? 0;
  if (current + reserveUsd > capUsd) {
    return { allowed: false, reason: "daily_cap_reached" };
  }

  memoryDailySpend.set(usageDate, current + reserveUsd);
  return { allowed: true };
}

export async function reconcileDailyLlmBudget(
  usageDate: string,
  reservedUsd: number,
  actualUsd: number
): Promise<void> {
  const deltaUsd = actualUsd - reservedUsd;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase.rpc("reconcile_llm_budget", {
      p_usage_date: usageDate,
      p_delta_usd: deltaUsd,
    });
    if (error) {
      console.error("[budget] Supabase reconcile error:", error.message);
    }
    return;
  }

  const current = memoryDailySpend.get(usageDate) ?? 0;
  memoryDailySpend.set(usageDate, Math.max(0, current + deltaUsd));
}