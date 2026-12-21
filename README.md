# BurnCheck by Meterline

BurnCheck estimates LLM API spend and compares deterministic cost-saving options across six providers. It is for engineers and founders who need to understand whether model changes, prompt caching, batch processing, routing, or committed capacity could reduce a real workload's bill.

## Production deployment status

**Deployed URL:** [https://burncheckit.vercel.app/](https://burncheckit.vercel.app/) — the production homepage responded when checked on 2026-12-21.

**Mobile Lighthouse results (reported 2026-12-21):** Performance 90, Accessibility 100, Best Practices 100.

## Screenshots and demo

Screenshots are in [`public/screenshots/`](./public/screenshots/).

| Screen | Preview |
| --- | --- |
| Workload intake | ![BurnCheck workload intake](./public/screenshots/workload-input.png) |
| Cost results | ![BurnCheck cost results](./public/screenshots/results-overview.png) |
| Model comparison | ![BurnCheck model comparison](./public/screenshots/model-comparison.png) |

**Demo video:** [Watch the BurnCheck walkthrough](./public/demo.webm). The recording demonstrates manual workload entry, calculation, and model comparison; it does not submit personal data or call the AI intake endpoint.

## Quick start

Requirements: Node.js 20+ and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without a Gemini key, the manual calculator remains usable; saving reports and AI intake need their respective server integrations configured.

### Environment variables

| Variable | Required for | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | Plain-English intake | Server-side Google AI Studio key; never expose with a `NEXT_PUBLIC_` prefix. |
| `DAILY_LLM_SPEND_CAP_USD` | Intake budget configuration | Defaults to $5/day; code enforces a hard maximum of $5/day. |
| `NEXT_PUBLIC_SUPABASE_URL` | Leads, reports, and production abuse guards | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Leads, reports, and production abuse guards | Server-only service-role key. Apply both SQL migrations before use. |
| `RESEND_API_KEY` | Transactional report email | Resend API key. |
| `RESEND_FROM_EMAIL` | Transactional report email | Verified sender address. |
| `NEXT_PUBLIC_APP_URL` | Share links and social metadata | Public site origin, with no trailing slash; use `http://localhost:3000` locally. |
| `RATE_LIMIT_SALT` | IP hashing | Optional stable salt; otherwise derived from the service-role key or a development fallback. |

Apply [`supabase/migrations/001_init.sql`](./supabase/migrations/001_init.sql) and [`supabase/migrations/002_reports.sql`](./supabase/migrations/002_reports.sql) to the Supabase project. Do not commit `.env.local` or production credentials.

### Validation

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

## Deploy

1. Import the repository into Vercel (or another Next.js-compatible host).
2. Configure the production environment variables above and apply the Supabase migrations.
3. Set `NEXT_PUBLIC_APP_URL` to the final HTTPS origin and redeploy.
4. Verify AI intake, lead storage, transactional email, a public report URL, and its Open Graph image using production configuration.
5. The mobile Lighthouse audit was run; results are recorded above.

**Production URL:** [https://burncheckit.vercel.app/](https://burncheckit.vercel.app/)

## Decisions

1. **Keep the cost engine deterministic.** Prices, tier filters, and savings are code, not LLM output, so the numbers can be inspected and tested.
2. **Make AI intake optional.** People can use the manual form when Gemini is disabled, rate-limited, or returns invalid data.
3. **Persist unsaved inputs in local storage.** Visitors can return to their workload without creating an account or sending it to the server.
4. **Apply savings levers sequentially.** Model choice precedes caching, batch, routing, and the Meterline discount to avoid counting the same dollar twice.
5. **Keep lead data server-side.** Supabase service-role access stays on the server, public report reads select non-PII fields, and IP limits plus a hard daily AI spend cap bound abuse.

## Product and engineering notes

- The catalog currently includes 18 entries across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq-hosted open-weight models.
- Full model, pricing, prompt, and architecture references are in [`MODEL_TIERS.md`](./MODEL_TIERS.md), [`PRICING_SOURCES.md`](./PRICING_SOURCES.md), [`PROMPTS.md`](./PROMPTS.md), and [`ARCHITECTURE.md`](./ARCHITECTURE.md).
- The automated test inventory is in [`TESTS.md`](./TESTS.md).
- Meterline is fictional and used only for the assignment.
