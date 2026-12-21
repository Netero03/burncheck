# Model Quality Tiers & Task Routing Policy

Every model in our catalog is assigned to a quality tier (**Tier 1: Frontier**, **Tier 2: Production Mid-Tier**, **Tier 3: High-Efficiency / Small**) per task type. When a user selects a quality requirement, the deterministic cost engine filters candidate models using the minimum acceptable tier for that task type before ranking by monthly cost.

## Tier Definitions & User Quality Mapping

- **Tier 1 (Frontier):** Top-decile reasoning, long-horizon agentic reliability, and complex multi-file code synthesis. Required whenever the user selects **`must_stay_frontier`**.
- **Tier 2 (Production Mid-Tier):** Strong general instruction following, structured JSON adherence, and reliable synthesis at 4x–10x lower cost than frontier models. Does not qualify for **`must_stay_frontier`**, which requires Tier 1 for every task type.
- **Tier 3 (High-Efficiency / Small):** Sub-second latency, low-cost models designed for high-volume classification, routing, and concise extraction. Qualifies for **`cheapest_that_works`** across all tasks, and **`good_enough_is_fine`** on `classification_extraction` and `summarisation`.

---

## Quality Tiers by Task Type

### 1. Chat & Conversational Assistants (`chat`)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`
  - *Source:* Artificial Analysis Intelligence Index (top 5 overall reasoning & conversational coherence) — https://artificialanalysis.ai/leaderboards/models & Chatbot Arena ELO — https://lmarena.ai/leaderboard
- **Tier 2 (Mid-Tier):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `mistral-medium-3.5`, `deepseek-v4-pro`, `openai/gpt-oss-120b`
  - *Source:* Artificial Analysis Intelligence Index (scores 45–58, within ~10% of frontier conversational preference) — https://artificialanalysis.ai/leaderboards/models
- **Tier 3 (Small):** `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash`, `deepseek-flash-offpeak`, `openai/gpt-oss-20b`
  - *Source:* Official provider model guidance positioning Luna, Haiku 5.5, and Flash-Lite for high-volume lightweight chat — https://platform.claude.com/docs/en/about-claude/pricing & https://openai.com/api/pricing/

### 2. Classification & Structured Extraction (`classification_extraction`)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`, `gpt-6.2-sol`, `claude-sonnet-5-5`
  - *Source:* LiveBench Instruction Following & JSON Schema Compliance benchmarks — https://livebench.ai/
- **Tier 2 (Mid-Tier):** `gemini-4-hydrogen`, `mistral-medium-3.5`, `deepseek-v4-pro`, `deepseek-flash`, `openai/gpt-oss-120b`, `gpt-6-luna`, `claude-haiku-5-5`
  - *Source:* Anthropic explicitly designates Claude Haiku 5.5 for "classification, extraction, and routing" — https://platform.claude.com/docs/en/about-claude/pricing; OpenAI designates GPT-6 Luna for "focused, high-volume tasks" — https://openai.com/api/pricing/
- **Tier 3 (Small):** `gemini-3.5-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash-offpeak`, `openai/gpt-oss-20b`, `meta-llama/llama-prompt-guard-2-86m`
  - *Source:* Mistral model documentation for Ministral 3 3B and Mistral Small 4 structured output — https://docs.mistral.ai/getting-started/models/models_overview/ & Groq model cards — https://console.groq.com/docs/models

### 3. Summarisation & Synthesis (`summarisation`)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`
  - *Source:* Artificial Analysis Long-Context & Needle-in-a-Haystack retrieval leaderboard — https://artificialanalysis.ai/leaderboards/models
- **Tier 2 (Mid-Tier):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `mistral-medium-3.5`, `deepseek-v4-pro`, `openai/gpt-oss-120b`
  - *Source:* Google Gemini API documentation (1M token context window across Gemini 4 Hydrogen and 3.8 Flash) — https://aistudio.google.com/docs/models
- **Tier 3 (Small):** `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash`, `deepseek-flash-offpeak`, `openai/gpt-oss-20b`
  - *Source:* Artificial Analysis Cost-per-Task efficiency rankings for short-to-medium document synthesis — https://artificialanalysis.ai/leaderboards/models

### 4. Code Generation & Debugging (`code_generation`)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`
  - *Source:* SWE-bench Verified & LiveBench Coding leaderboard — https://livebench.ai/ & Anthropic Opus 5.5 model card ("long-running agentic coding") — https://platform.claude.com/docs/en/about-claude/pricing
- **Tier 2 (Mid-Tier):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro`, `deepseek-flash`, `openai/gpt-oss-120b`
  - *Source:* DeepSeek API documentation (FIM completion & coding benchmarks on V4 Pro and V4.1 Flash) — https://api-docs.deepseek.com/quick_start/pricing/ & OpenAI GPT-6.2 Sol ("from coding to powering agents at scale") — https://openai.com/api/pricing/
- **Tier 3 (Small):** `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash-offpeak`, `openai/gpt-oss-20b`
  - *Source:* Groq GPT-OSS 20B & Mistral Small 4 model cards for boilerplate/autocomplete generation — https://console.groq.com/docs/models

### 5. RAG & Document Q&A (`rag_qa`)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`
  - *Source:* Artificial Analysis Grounded Q&A / Hallucination resistance benchmarks — https://artificialanalysis.ai/leaderboards/models
- **Tier 2 (Mid-Tier):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `mistral-medium-3.5`, `deepseek-v4-pro`, `openai/gpt-oss-120b`
  - *Source:* Google Gemini 1M context window & context caching documentation — https://ai.google.dev/gemini-api/docs/pricing
- **Tier 3 (Small):** `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash`, `deepseek-flash-offpeak`, `openai/gpt-oss-20b`
  - *Source:* Provider documentation for low-latency chunk Q&A — https://openai.com/api/pricing/

### 6. Agentic & Multi-Step Tool Use (`agentic_multistep`)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`
  - *Source:* Artificial Analysis Agentic & Tool-Use Index — https://artificialanalysis.ai/leaderboards/models & Anthropic Opus 5.5 documentation — https://platform.claude.com/docs/en/about-claude/pricing
- **Tier 2 (Mid-Tier):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro`, `openai/gpt-oss-120b`
  - *Source:* Groq GPT-OSS 120B model card ("built-in browser search and code execution, and reasoning capabilities") — https://console.groq.com/docs/models
- **Tier 3 (Small):** `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-4`, `deepseek-flash`, `openai/gpt-oss-20b`
  - *Source:* Restricted to `cheapest_that_works` due to multi-hop tool-call compounding error rates on <30B models — https://livebench.ai/

---

## Where Judgment Was Used

1. **Task-Sensitive Tier Thresholds for `good_enough_is_fine`:** Public leaderboards show diminishing accuracy returns above mid-tier models for closed-set tagging, entity extraction, and sentiment routing. Therefore, when a user selects `good_enough_is_fine` on `classification_extraction` or `summarisation`, our engine permits **Tier 3** models (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `mistral-small-4`). Conversely, for `agentic_multistep` and `code_generation`, `good_enough_is_fine` strictly requires **Tier 2 or higher** because small-model tool-call failures compound across steps. A current model that falls outside the selected tier is replaced with the cheapest eligible model, even when that means higher estimated spend.
2. **Mapping DeepSeek's Two-Model Lineup to Three Tiers:** As of December 16, 2026, DeepSeek exposes two primary model endpoints (`deepseek-v4-pro` and `deepseek-flash`) with a 50% off-peak schedule outside UTC business hours. Rather than inventing a third model name, we assign `deepseek-v4-pro` to Tier 2, `deepseek-flash` (peak/thinking) to Tier 3, and `deepseek-flash-offpeak` (scheduled off-peak batch execution) as the budget entry for asynchronous workloads.
3. **Guardrail Classifier Exclusion (`meta-llama/llama-prompt-guard-2-86m`):** Groq's smallest production model (`llama-prompt-guard-2-86m`, $0.04/1M tokens) is a specialized 86M classifier rather than a generative LLM. We restrict it exclusively to `classification_extraction` under `cheapest_that_works` so the engine never recommends an 86M classifier for open-ended chat or code generation.