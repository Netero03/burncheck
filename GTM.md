# Go-To-Market Plan: BurnCheck by Meterline

## Exact Target User
Our primary user is a **VP of Engineering, Head of AI, or Founding Engineer at a Seed to Series B B2B SaaS company (10–80 employees)** running at least one customer-facing LLM feature (support bot, copilot, document extractor, or RAG workflow) and spending **$5,000–$30,000/month** on OpenAI, Anthropic, or Gemini APIs. They own technical architecture and model-routing decisions, feel direct pressure on gross margins, and do not have a dedicated ML infra team benchmarking new models every month.

## The Trigger Moment
They look for this tool right after an uncomfortable billing surprise: their monthly LLM invoice jumped 2–3x following a feature launch, a customer tier expanded usage, or the CEO/board asked them to trim infrastructure spend to preserve SaaS gross margins ahead of fundraising. At that moment they search Google, Reddit, or Hacker News for queries like *"reduce OpenAI API bill without hurting quality"*, *"prompt caching vs batch API savings calculator"*, or *"cheaper alternative to GPT/Opus for classification and chat"*.

## Where They Spend Time Online
- **Forums & Q&A:** Hacker News (`Show HN` and `Ask HN` threads on LLM inference costs), `r/LocalLLaMA`, `r/SaaS`, and YC Bookface alumni threads.
- **Newsletters:** *Latent Space*, *TLDR AI*, *Ben's Bites*, and *Pointer.io*.
- **Discord & Slack:** Latent Space Discord, AI Engineer community Discord, and founder-led Slack groups for B2B SaaS CTOs (e.g., Rands Leadership Slack, Wiz/VC portfolio Slacks).
- **X (Twitter):** Lists covering applied AI engineers, LLM evaluation/routing builders, and indie SaaS founders sharing monthly Stripe vs. OpenAI margin breakdowns.

## First 100 Users in 30 Days ($0 Paid Budget)
- **Week 1 (10 users — Warm outreach):** DM 40 founders and engineering leads from my college alumni network, LinkedIn, and Discord groups who actively ship LLM features. Ask them to run one real workload line through BurnCheck (no signup required) and reply with one number they agree with or challenge.
- **Week 2 (8 users — Technical teardown + Show HN):** Publish a concise engineering teardown (*"We checked caching and batch pricing rules across 6 LLM providers—here is where calculators double-count"*) highlighting verified quirks like Mistral's zero batch discount and Anthropic's 1.25x cache-write surcharge, paired with a `Show HN` post linking directly to BurnCheck.
- **Week 3 (6 users — Earned newsletter & thread drops):** Pitch *TLDR AI*, *Latent Space*, and *Pointer.io* using the transparent `PRICING_SOURCES.md` angle. Reply helpfully in live X and Reddit threads where developers share runaway API bills, linking only the calculator—not a sales page.
- **Week 4 (6 users — Share-loop amplification):** Prompt users who save reports to share their anonymized `/report/[id]` Open Graph preview cards in Slack or on X (*"Audited our stack—found $14k/yr without downgrading critical chats"*).

## Distribution Channel Only Meterline Could Use
**Gateway Telemetry & Instant "Shadow Audit":** Because Meterline operates the committed-capacity proxy and routing gateway, it uniquely possesses live production benchmark-per-dollar data across anonymized customer workloads. Meterline can surface verified peer percentiles inside BurnCheck (*"Similar 50k-chat workloads routed via Meterline cut spend by 34%"*) and trigger one-click BurnCheck re-audits inside existing customer billing dashboards whenever spend spikes over 20% month-over-month—offering a drop-in proxy key (`baseURL` change only) to capture the 20% committed discount immediately.

## Good Week-1 Numbers
- **10** unique cold visitors (organic + warm outreach)
- **8** completed deterministic cost calculations (`~30–40%` activation)
- **6** saved reports / captured work emails (`20–30%` of completed runs)
- **2–3** high-savings leads (`>$1,000/mo` identified) requesting a Meterline walkthrough
- **6** public `/report/[id]` shares generating click-throughs
- **0** unhandled server errors and **$0** runaway LLM spend above the `$5/day` cap