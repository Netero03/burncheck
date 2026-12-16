# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 3.5
**Shipped today:** Bootstrapped the Next.js 15 + TypeScript + Tailwind + shadcn/ui repository (`burncheck`), configured GitHub Actions CI (`lint`, `typecheck`, `vitest`), defined Zod schemas for multi-line LLM workloads, locked `PRICING_SOURCES.md` and `MODEL_TIERS.md` with verified December 16, 2026 provider pricing and benchmark citations across 6 providers (18 models), and implemented `src/data/models.ts`.
**Learned:** Provider caching and batch rules vary sharply—Anthropic charges a 1.25x cache-write surcharge on 5-minute TTLs while OpenAI and Google use implicit caching at base input rates, and Mistral does not publish a flat batch discount. Encoding these exact rules per model avoids inflated savings estimates.
**Stuck on:** Drafting short messages to senior engineers to book the 3 required customer interviews without sounding spammy; rewrote the pitch to ask for just 10 minutes of honest feedback on how they track LLM spend.
**Tomorrow:** Build the deterministic sequential cost engine (`src/lib/cost-engine.ts`), write 6+ unit tests proving levers do not double-count, build the multi-line workload form with `localStorage` persistence, and send outreach messages to book 3 customer interviews.