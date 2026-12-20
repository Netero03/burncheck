# Product & Growth Metrics: BurnCheck

Because teams audit their LLM API spend a few times a year—not every morning—**Daily Active Users (DAU) is the wrong metric** for BurnCheck. Optimizing for DAU rewards repeat curiosity instead of high-intent buyers. Metrics below are tailored to a high-trust B2B lead-generation tool.

## North Star Metric
**Qualified High-Savings Leads per Month** — the number of unique saved reports identifying **> $1,000/month** in potential savings accompanied by a verified work email.

*Why:* This single number fuses both sides of the product's job. It measures **user value** (engineers only leave their email when the breakdown feels credible and substantial) and **Meterline pipeline health** (only `>$1,000/mo` spenders justify a sales call and committed-capacity onboarding).

## 3 Input Metrics That Drive It
1. **Calculation Completion Rate** — `% of unique landing visitors who click "Calculate Savings Breakdown"`. Captures cold-visitor clarity, plain-English intake reliability, and form friction.
2. **High-Savings Report-to-Email Conversion Rate** — `% of calculated reports showing >$1,000/mo savings that submit the lead form`. Directly measures whether users trust our pricing sources, sequential lever math, and Meterline value proposition.
3. **Share-Loop Referral Rate** — `new unique sessions per saved public /report/[id] URL` (clicks from X, Slack, or HN preview cards). Measures whether the dynamic Open Graph image turns one audit into organic top-of-funnel volume.

## What We Would Instrument First
Before adding complex dashboards, emit **6 lightweight, privacy-safe events** (e.g., PostHog free tier or a Supabase `events` table, with no raw prompt text or PII):
- `page_viewed` (with referrer / `utm_source` or `?ref=report`)
- `intake_submitted` & `intake_fallback_triggered` (reason code: `timeout`, `schema_error`, `daily_cap_reached`, `rate_limited`)
- `report_calculated` (bucketed `savings_band`, `line_count`, AI vs. manual path)
- `report_saved` (`report_type`, `savings_band`, `wants_call`)
- `share_link_copied` & `public_report_viewed`

## What Number Would Make Us Change Direction
- **Report-to-Email Conversion < 5%** across the first 200 completed calculations *(or **0 booked calls** from the first 25 high-savings leads)*: indicates engineers do not trust estimated token inputs or static benchmarks. Pivot from manual intake toward **OpenAI/Anthropic usage CSV import** and a **live side-by-side prompt spot-check**.
- **AI Intake Fallback Rate > 15%** over 100 parses: tighten the Gemini prompt/schema and make one-click workload presets the primary entry path instead of free text.