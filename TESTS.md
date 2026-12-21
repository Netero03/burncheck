# Automated Tests

Run the complete suite with `npm test` (Vitest). The repository currently has 14 tests across the two files below: 9 cost-engine tests and 5 intake-output validation tests.

## Cost engine — `tests/cost-engine.test.ts`

| Test | Coverage |
| --- | --- |
| `computes baseline monthly cost from published per-token rates` | Converts request and token volumes into monthly input/output cost. |
| `respects quality tiers during model downgrade` | Keeps a frontier-eligible recommendation for a frontier requirement and selects an eligible mid-tier option for code generation. |
| `recommends a quality-eligible model when the current model misses the requirement` | Requires an eligible replacement even when it costs more; checks the quality-mismatch flag and negative model-change savings. |
| `restricts Prompt Guard 86M classifier strictly to classification_extraction` | Prevents a specialized classifier from appearing as a generative-task recommendation. |
| `accounts for Anthropic 1.25x cache write surcharge and skips cold low-volume traffic` | Applies cache write/read prices and disables the caching assumption below the request threshold. |
| `never double-counts levers and computes caching on recommended model, not old model` | Verifies sequential levers, recommended-model cache math, and the telescoping total. |
| `yields $0 cache and $0 batch savings for providers without those discounts (Mistral)` | Does not invent unsupported cache or batch discounts. |
| `flags already-efficient setups under $50/month honestly` | Uses the low-savings band for an efficient workload. |
| `aggregates multi-line workloads and flags >$1,000/month savings for Meterline CTA` | Aggregates multiple workload lines, annual savings, lever totals, and the high-savings band. |

## Intake validation — `tests/intake-validation.test.ts`

| Test | Coverage |
| --- | --- |
| `accepts valid multi-line LLM JSON (even wrapped in markdown fences)` | Parses multiple lines, strips JSON fences, assigns IDs, retains inferred fields, and returns notes. |
| `rejects empty or malformed JSON responses for clean fallback` | Rejects blank and syntactically invalid model output. |
| `rejects payloads violating Zod schema constraints (negative volume, invalid task, empty lines)` | Rejects invalid values and empty line arrays. |
| `rejects hallucinated model IDs and provider/model mismatches` | Requires catalog membership and provider/model consistency. |
| `deduplicates and strips unrecognized keys from inferredFields` | Keeps only allowed inferred-field names and removes duplicates. |

Run a single file with `npm test -- tests/cost-engine.test.ts` or `npm test -- tests/intake-validation.test.ts`.