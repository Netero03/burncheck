# Landing Copy: BurnCheck by Meterline

## Hero Headline *(7 words — limit: 10)*
Cut your LLM API bill without guessing

## Hero Subheadline *(20 words — limit: 25)*
Compare 18 models across 6 providers using deterministic math. Spot missed caching, batch, and routing savings in seconds—no signup required.

## Primary CTA Copy
- **AI intake shortcut:** `Fill form from description`
- **Core deterministic audit button:** `Calculate Savings Breakdown`
- **Post-result high-savings CTA (`>$1,000/mo`):** `Save Report & Book Call`
- **Post-result low-savings CTA (`<$50/mo`):** `Notify me when prices drop for my stack`

## Social Proof Block *(MOCKED — placeholder copy for launch layout)*
> **[MOCKED]** *"We moved ticket tagging off a frontier model and turned on 24-hour batch processing the same afternoon—trimmed our monthly API bill by 61% without a single accuracy regression."* — **R.K., Founding Engineer at Series A support SaaS**
>
> **[MOCKED]** *"The only LLM cost calculator that didn't double-count caching against the old model. I pasted the link straight into our engineering review doc."* — **M.S., VP of Engineering, 35-person B2B fintech**
>
> **[MOCKED]** *Used to audit 1,200+ workloads across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.*

## FAQ

### 1. Is my data stored?
No login is required to calculate your savings. While you edit the calculator, your workload lines stay strictly inside your browser's `localStorage`. We only save your workloads and optional contact details (email, company, role, spend band) to Postgres if you explicitly submit the **Save & Share** form—and even then, your email address, company name, and role are stripped out of the public `/report/[id]` URL and preview card.

### 2. How accurate is this?
All cost calculations use pure deterministic TypeScript math against published per-token, prompt-caching, and batch rates verified directly from official OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq pricing docs on December 16, 2026 (listed in `PRICING_SOURCES.md`). Model quality tiers trace to public leaderboards and provider docs (`MODEL_TIERS.md`). Real bills still fluctuate based on exact cache TTL hit rates, output-length variance, and peak/off-peak schedules, so treat estimates as a conservative planning baseline before benchmarking on your own eval set.

### 3. Do I need to create an account or connect my API keys?
No. BurnCheck never asks for OpenAI, Anthropic, or Gemini API keys and requires zero authentication to view your full cost breakdown. An email is only requested after you see your results if you want a saved copy, a public share link, or price-drop alerts.

### 4. Why don't caching and batch discounts stack on my current model?
Because savings levers interact. If switching from a flagship model to a mid-tier model cuts your bill by 75%, calculating caching discounts against the old flagship rate would invent fake savings. BurnCheck applies levers sequentially—downgrade first, then prompt caching on the *recommended* model, then batch pricing on remaining async spend, smart routing, and finally Meterline's 20% committed-capacity discount—so every dollar adds up with zero double-counting.

### 5. What if my LLM setup is already cheap and well-optimized?
BurnCheck says so honestly. Whenever total potential savings fall under $50/month, we tell you not to waste time switching gateways and skip the Meterline sales pitch. Instead, you can opt in to an email alert when providers drop prices on the specific models you already use.