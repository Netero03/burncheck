# Unit Economics: BurnCheck as a Meterline Lead Engine

*(Read carefully before interviews — make sure you can explain the gross vs. net margin math below in your own words.)*

## 1. Customer Value (LTV) & Margin Assumptions
Assume the median converted customer is a Seed–Series B SaaS team spending **$10,000/month ($120,000/year)** at published LLM list rates.

- **Customer price on Meterline (flat 20% discount):** `$10,000 × 0.80 =` **$8,000/month billed** (**$96,000/year** gross contract spend).
- **Meterline procurement cost (assumption):** Bulk committed capacity purchased across providers at an average **30% discount off list** = **$7,000/month COGS**.
- **Meterline gross margin (net spread):** `$8,000 − $7,000 =` **$1,000/month gross profit per customer** (**$12,000/year net ARR**, a **12.5% gross margin** on billed spend).
- **Retention:** Assuming **~4% monthly churn** (~24-month average customer lifetime on sticky proxy infrastructure):
  - **Gross Profit LTV** = `$1,000/mo × 24 months =` **$24,000 per paying customer**.

*(If a team routes even more traffic onto Meterline after onboarding, net margin expands through expansion revenue—not assumed here to stay conservative.)*

## 2. Funnel Conversion Assumptions
From BurnCheck's lead-gen flow (starting at cold visitors completing a calculation):
- **Completed Report → Email Saved:** **20%** (1 in 5 users saves/shares the breakdown)
- **Email Saved → Call Booked:** **25%** (driven mainly by `>$1,000/mo` high-savings prompts)
- **Call Booked → Paying Customer:** **20%** (realistic for self-qualified infrastructure buyers with immediate bill pain)
- **Blended Report → Paying Customer:** `0.20 × 0.25 × 0.20 =` **1.0%** (**1 paying customer per 100 completed reports**).

At **$12,000 annual gross profit** per customer, the expected gross-profit value of one completed report is **$120/report** (or **$240 LTV** lifetime).

## 3. Customer Acquisition Cost (CAC) by Channel
Assume founder/sales time is valued at **$75/hour** and sales calls + onboarding take **6 hours per closed deal** ($450 sales cost):

| GTM Channel | Direct Cash Spend | Time / Tool Cost per Customer | Est. Total CAC |
| :--- | :--- | :--- | :--- |
| Warm outreach / Show HN / Reddit | $0 | ~10 hrs outreach/content ($750) + $450 sales + $0.50 LLM intake | **~$1,200** |
| Newsletter (earned pitch) | $0 | ~4 hrs pitching ($300) + $450 sales | **~$750** |
| Newsletter (paid sponsorship, future) | $2,000 / send (~400 reports → 4 customers) | $500 cash + $450 sales | **~$950** |
| Public `/report/[id]` OG share loop | $0 | Hosting/DB (~$2) + $450 sales | **~$452** |
| Meterline Gateway Telemetry / Shadow Audit | $0 | Maint. (~$250 allocated) + $450 sales (higher close rate) | **~$700** |

**LLM Cost Safety:** `gemini-3.5-flash-lite` intake is capped at `$0.005` reserved per parse (`$5/day` ceiling). Even 100 reports cost **≤ $0.50 total** to parse—negligible against **$24,000 LTV**.

## 4. Break-Even & Profitability Thresholds
At a conservative blended **CAC of $1,000** and **$24,000 LTV**:
- **LTV:CAC ratio** = **24:1**; **CAC payback** = **1.0 month** of gross profit (`$1,000/mo`).
- **Minimum profitable conversion rate** (requiring 3:1 LTV:CAC, so max $8,000 CAC): even at **$450 sales cost + $100 channel cost per 100 reports**, Meterline breaks even at **~0.05%–0.1% Report → Paying**, and clears healthy 3:1 SaaS efficiency well below our **1.0%** target.

## 5. Path to $1M ARR in 18 Months
- **On Net Revenue / Gross-Profit ARR ($12,000/customer/yr):** `$1,000,000 / $12,000 =` **84 active paying customers** (managing `$8.06M/yr` of API spend).
  - At **1.0% Report → Paying**, BurnCheck needs **8,400 completed reports** over 18 months (**~467 reports/month**, ~16/day), accounting for ~15% logo churn → **~9,800 total reports** (~544/mo).
- **What must be true:**
  1. High-savings teams (`>$1,000/mo`) must trust the deterministic pricing and quality tiers enough to convert **≥ 20%** of calls.
  2. At least **15–20%** of new reports must come organically from shared `/report/[id]` cards and newsletter backlinks to keep paid CAC below **$1,000**.
  3. Meterline must sustain **≥ 10 percentage points** of net spread between wholesale committed capacity and the 20% customer discount.