# Architecture: BurnCheck by Meterline

## 1. System Diagram

```mermaid
flowchart TB
    User["Cold Visitor / Engineer<br/>(Browser)"]
    Local["localStorage<br/>burncheck_workload_lines_v1"]
    Engine["Shared Deterministic Cost Engine<br/>src/lib/cost-engine.ts<br/>18 models, 6 providers, zero AI"]

    subgraph Vercel["Next.js 16 App Router (Vercel)"]
        Home["GET /<br/>BurnCheckClient + ResultsDashboard"]
        IntakeAPI["POST /api/intake<br/>Node.js runtime, 10s timeout"]
        ReportsAPI["POST /api/reports<br/>Node.js runtime, server recompute"]
        PublicPage["GET /report/[id]<br/>PII stripped, OG and Twitter tags"]
        OGImage["GET /report/[id]/opengraph-image<br/>next/og 1200x630 PNG"]
    end

    Gemini["Google AI Studio<br/>gemini-3.5-flash-lite<br/>Structured JSON output"]
    Supabase["Supabase Postgres<br/>daily_llm_usage ($5/day cap)<br/>intake_rate_limits (hashed IP)<br/>reports (RLS enabled, no anon access)"]
    Resend["Resend API<br/>HTML and plain-text email"]

    User -->|"1. Plain English or manual form"| Home
    Home <-->|"Persist edits"| Local
    Home -->|"2. Optional AI parse"| IntakeAPI
    IntakeAPI -->|"Check IP limit and reserve $0.005"| Supabase
    IntakeAPI -->|"Strict responseSchema call"| Gemini
    Gemini -->|"JSON + usageMetadata"| IntakeAPI
    IntakeAPI -->|"Reconcile actual token cost"| Supabase
    IntakeAPI -->|"Validated lines + inferredFields"| Home

    Home -->|"3. Review and calculate (client-side)"| Engine
    Engine -->|"Sequential lever breakdown"| Home

    Home -->|"4. Save and share (email + optional fields)"| ReportsAPI
    ReportsAPI -->|"Rate limit + honeypot check"| Supabase
    ReportsAPI -->|"Recompute deterministically (server-side)"| Engine
    ReportsAPI -->|"Insert lead + non-PII report JSON"| Supabase
    ReportsAPI -->|"Send public link email"| Resend

    User -->|"5. Share URL on X, Slack, or HN"| PublicPage
    PublicPage -->|"getPublicReportById (non-PII SELECT)"| Supabase
    OGImage -->|"getPublicReportById (non-PII SELECT)"| Supabase
```

## 2. Data Flow: Plain-English Input to Final Report

1. **Cold Arrival and Local Persistence:** A visitor lands on `/` with no login gate. `BurnCheckClient.tsx` restores saved workload lines from `localStorage` (`burncheck_workload_lines_v1`) using `useSyncExternalStore` and validates them with `WorkloadLineSchema` (Zod), avoiding React hydration mismatches and cascading effect renders.
2. **Optional AI Intake (`POST /api/intake`):** When a user submits plain English (10–2,000 characters), the server route checks a fixed-window IP rate limit (`10` requests/hour per salted SHA-256 IP hash), atomically reserves `$0.005` against the UTC `$5.00/day` budget via Postgres RPC (`reserve_llm_budget`), and calls `gemini-3.5-flash-lite` with `responseMimeType: "application/json"`, a strict `responseSchema`, `temperature: 0.1`, and a 10-second timeout.
3. **Validation and Graceful Fallback:** Raw model output goes through Markdown code-fence stripping, `JSON.parse`, `IntakeResponseSchema.safeParse`, and a `MODEL_CATALOG` check verifying that every `modelId` exists and belongs to the stated `provider`. If the key is absent, the budget or IP cap is hit, the call times out, or validation fails, the API returns a structured error and the UI directs the user straight to the manual form.
4. **Human Review Before Calculation:** Validated lines replace form state and clear any prior report so users inspect and edit every field flagged in `inferredFields` before clicking **Calculate Savings Breakdown**. Editing inputs after calculation triggers a stale-results warning banner and keeps a `calculatedLines` snapshot so saved reports always match the numbers on screen.
5. **Deterministic Cost Calculation (`src/lib/cost-engine.ts`):** Zero AI is used in pricing or recommendations. Pure TypeScript functions apply optimization levers sequentially per workload line — **Baseline → Model Downgrade → Prompt Caching (on the recommended model, 90% steady-state hit rate when volume >= 100 req/month) → Batch Pricing (on post-cache spend) → Smart Routing (task-specific split, disabled when `must_stay_frontier`) → Meterline Committed Capacity (flat 20% discount applied last)**. The exact telescoping sum guarantees zero double-counting.
6. **Lead Capture and Tamper-Proof Storage (`POST /api/reports`):** Email (plus optional company name, role, spend band, and walkthrough opt-in) is requested only after results are displayed. The endpoint enforces a separate `reports:` IP rate-limit bucket (10/hour), rejects filled honeypot fields (`website`), validates models against `MODEL_CATALOG`, **recomputes the full report deterministically on the server** so savings figures cannot be spoofed, stores the record in Supabase `reports` (RLS enabled, no public `anon` policies) under a 12-character `base64url` ID, and sends the report email via Resend.
7. **Public Shareable URL and Growth Loop (`/report/[id]`):** Both `page.tsx` and `opengraph-image.tsx` call `getPublicReportById(id)`, which runs an explicit non-PII `SELECT` excluding `email`, `company_name`, `role`, and `spend_band`. The page emits Open Graph and Twitter/X `summary_large_image` tags pointing to a dynamically rendered `1200x630` PNG card displaying the savings figure and workload count.

## 3. Why I Chose This Stack

- **Next.js 16 (App Router, Turbopack) + TypeScript:** Keeps the UI, server-side API routes (isolating Gemini, Supabase, and Resend secrets from the client bundle), dynamic SEO/OG metadata, and `next/og` image generation in one typed codebase with direct Vercel deployment. TypeScript catches schema, unit, and model-ID mismatches at compile time via `tsc --noEmit` in CI. (`cacheComponents` and `partialPrefetching` are intentionally disabled in `next.config.ts` so dynamic Supabase reads and Node.js API runtime exports behave cleanly.)
- **Tailwind CSS + shadcn/ui (no chart library):** Building `LeverChart.tsx` with pure Tailwind horizontal bars and ARIA `progressbar` attributes avoids heavy charting bundles, keeping mobile Lighthouse Performance and Accessibility high.
- **Zod:** Provides one runtime validation layer shared across `localStorage` restoration, LLM JSON parsing, and `POST /api/reports` inputs from `src/types/workload.ts`.
- **Google Gemini (`gemini-3.5-flash-lite` via `@google/genai`):** Fast, structured-schema extraction available on Google AI Studio's free tier, keeping parsing cheap and predictable.
- **Supabase Postgres:** Supports atomic PL/pgSQL RPC functions (`reserve_llm_budget`, `reconcile_llm_budget`, `check_ip_rate_limit`) that stop concurrent requests from racing past the `$5/day` ceiling, plus Row Level Security blocking direct browser access to lead emails.
- **Resend:** Simple Node.js SDK supporting HTML + plain-text transactional emails on a free tier suitable for launch demos.
- **Vitest:** Fast ESM/TypeScript test runner executing all 14 deterministic unit tests in under a second with zero API keys required.

## 4. How LLM Cost and Latency Are Bounded

- **Strict Input/Output Limits:** Descriptions are clamped to `10–2,000` characters, `maxOutputTokens` is capped at `1,500`, `temperature` is fixed at `0.1`, and `inferredFields` uses a flat string array instead of nested `{ value, inferred }` objects to cut output token volume.
- **Atomic Hard $5/Day Spend Cap:** `getDailySpendCapUsd()` enforces a code-level ceiling of `$5.00` regardless of environment variable overrides. Before calling Gemini, `reserve_llm_budget()` atomically checks `spent_usd + 0.005 <= cap` in Postgres; afterward, `reconcile_llm_budget()` adjusts the row down to actual `usageMetadata` token cost. Timeouts and unknown errors intentionally **do not refund** the reservation so billed upstream retries cannot bypass the cap.
- **Per-IP Rate Limiting and Fail-Closed Production Guards:** `check_ip_rate_limit()` limits intake calls to `10` parses/hour per salted SHA-256 hashed IP (no raw IPs stored). In-memory fallback applies only outside production; if Supabase is missing or errors in production, the route returns `503` and falls back to the manual form instead of failing open.
- **Latency Ceiling:** A `Promise.race` 10-second timeout caps worst-case wait time on `/api/intake`. Once extracted, all cost calculations execute synchronously in pure TypeScript with zero network latency.

## 5. What I'd Change to Handle 10,000 Reports / Day

1. **Move Rate Limiting and Spend Counters to Redis (Upstash):** At ~7+ reports/minute average (and bursty Hacker News spikes of 50–100 req/sec), hot-row updates on `daily_llm_usage` and `intake_rate_limits` create Postgres lock contention. Atomic Redis sliding-window counters drop check latency under 5 ms and shield the database.
2. **Add Connection Pooling and Read Replicas:** Route serverless connections through Supabase Supavisor (transaction pooling) and direct public `/report/[id]` reads to a replica.
3. **Cache Immutable Reports and OG Images:** Saved reports never mutate once inserted. Adding `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` and storing generated `1200x630` PNG cards in object storage (Cloudflare R2 or S3) on creation prevents repeated serverless image renders from social crawlers.
4. **Queue Transactional Emails:** Decouple Resend calls from the synchronous `POST /api/reports` response via a background queue (e.g., QStash, Inngest, or SQS) with retries and idempotency keys so email latency or transient provider outages never block report creation.
5. **Versioned Database Pricing Catalog:** Move `src/data/models.ts` into a versioned `model_prices` table referenced by each saved report, paired with a scheduled price-drift checker that powers automated "price drop for my stack" alerts.
6. **Adaptive Abuse Protection and Observability:** Add Cloudflare Turnstile on suspicious traffic spikes, structured logging with OpenTelemetry tracing, and alerts for intake fallback rate (>15%), API p95 latency, and daily LLM spend reaching 80% of cap.