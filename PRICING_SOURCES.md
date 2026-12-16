# Pricing Sources

All per-token rates, prompt-caching multipliers, and batch discounts in the cost engine were verified against official provider documentation on **2026-12-16**. All prices are in USD per 1,000,000 (1M) tokens.

## OpenAI
- GPT-6.3 Astra (`gpt-6.3-astra`, Flagship): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: write $8.00 (standard input rate; implicit caching) / read $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API (24h async): 50% discount ($4.00 input / $20.00 output per 1M tokens) — https://openai.com/api/pricing/ — checked 2026-12-16
- GPT-6.2 Sol (`gpt-6.2-sol`, Mid-Tier): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: write $2.00 (standard input rate) / read $0.10 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API (24h async): 50% discount ($1.00 input / $5.00 output per 1M tokens) — https://openai.com/api/pricing/ — checked 2026-12-16
- GPT-6 Luna (`gpt-6-luna`, Smallest): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: write $0.10 (standard input rate) / read $0.01 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API (24h async): 50% discount ($0.05 input / $0.25 output per 1M tokens) — https://openai.com/api/pricing/ — checked 2026-12-16

## Anthropic
- Claude Opus 5.5 (`claude-opus-5-5`, Flagship): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write $5.00 (5m TTL) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API (24h async): 50% discount ($2.00 input / $10.00 output per 1M tokens) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Sonnet 5.5 (`claude-sonnet-5-5`, Mid-Tier): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write $2.50 (5m TTL) / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API (24h async): 50% discount ($1.00 input / $5.00 output per 1M tokens) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Haiku 5.5 (`claude-haiku-5-5`, Smallest, prompts <= 100k tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write $0.125 (5m TTL) / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API (24h async): 50% discount ($0.05 input / $0.25 output per 1M tokens) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

## Google (Gemini)
- Gemini 4 Carbon (`gemini-4-carbon`, Flagship; replaces retired `gemini-4-argon` as of Dec 15, 2026): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching: write $4.00 (standard input rate; implicit caching) / read $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Batch API (24h async): 50% discount ($2.00 input / $10.00 output per 1M tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Hydrogen (`gemini-4-hydrogen`, Mid-Tier): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching: write $1.50 (standard input rate) / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Batch API (24h async): 50% discount ($0.75 input / $3.75 output per 1M tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`, Smallest): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.30 (standard input rate) / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Batch API (24h async): 50% discount ($0.15 input / $1.25 output per 1M tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral
- Mistral Medium 3.5 (`mistral-medium-3.5`, Flagship): input $1.50 / output $7.50 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16
  - Prompt caching: not separately discounted on standard pay-as-you-go API (0% cache discount applied in engine) — https://mistral.ai/pricing/ — checked 2026-12-16
  - Batch API: no published flat batch discount tier (0% batch discount applied in engine) — https://mistral.ai/pricing/ — checked 2026-12-16
- Mistral Small 4 (`mistral-small-4`, Mid-Tier): input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16
  - Prompt caching: not separately discounted on standard API — https://mistral.ai/pricing/ — checked 2026-12-16
  - Batch API: no published flat batch discount tier — https://mistral.ai/pricing/ — checked 2026-12-16
- Ministral 3 3B (`ministral-3-3b`, Smallest): input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16
  - Prompt caching: not separately discounted on standard API — https://mistral.ai/pricing/ — checked 2026-12-16
  - Batch API: no published flat batch discount tier — https://mistral.ai/pricing/ — checked 2026-12-16

## DeepSeek
*Note: DeepSeek bills peak hours (01:00–04:00 & 06:00–10:00 UTC Mon–Fri) at 2x off-peak rates. The cost engine uses conservative Peak rates by default so monthly estimates never under-budget production workloads.*
- DeepSeek V4 Pro (`deepseek-v4-pro`, Flagship): input $1.32 (cache miss, peak) / output $3.96 (peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Prompt caching: write $1.32 (cache miss rate; automatic prefix caching) / read $0.044 (cache hit, peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Batch / Off-Peak Window (async jobs scheduled outside UTC peak windows): 50% discount ($0.66 input / $1.98 output per 1M tokens) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- DeepSeek V4.1 Flash (`deepseek-flash`, Mid-Tier / Reasoning): input $0.30 (cache miss, peak) / output $1.20 (peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Prompt caching: write $0.30 (cache miss rate; automatic prefix caching) / read $0.006 (cache hit, peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Batch / Off-Peak Window (async jobs scheduled outside UTC peak windows): 50% discount ($0.15 input / $0.60 output per 1M tokens) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- DeepSeek V4.1 Flash Off-Peak / Non-Thinking (`deepseek-flash-offpeak`, Smallest / High-Throughput): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Prompt caching: write $0.15 / read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Batch API: 0% additional batch discount beyond off-peak schedule — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16

## Groq (Open-Weight Hosted Inference)
- GPT-OSS 120B (`openai/gpt-oss-120b`, Flagship Open-Weight): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching: 50% discount on cached prompt tokens ($0.165 read / $0.33 write per 1M tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
  - Batch API (24h async): 50% discount ($0.165 input / $0.355 output per 1M tokens) — https://console.groq.com/docs/batch — checked 2026-12-16
- GPT-OSS 20B (`openai/gpt-oss-20b`, Mid-Tier Open-Weight): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching: 50% discount on cached prompt tokens ($0.085 read / $0.17 write per 1M tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
  - Batch API (24h async): 50% discount ($0.085 input / $0.18 output per 1M tokens) — https://console.groq.com/docs/batch — checked 2026-12-16
- Llama Prompt Guard 2 86M (`meta-llama/llama-prompt-guard-2-86m`, Smallest Open-Weight): input $0.04 / output $0.04 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching: not applicable / 0% discount — https://console.groq.com/docs/models — checked 2026-12-16
  - Batch API: 0% discount — https://console.groq.com/docs/models — checked 2026-12-16