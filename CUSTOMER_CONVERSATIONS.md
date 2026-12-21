# Customer Conversations

The notes below reflect the information supplied for three conversations with developers/founders who actively pay for LLM APIs. Summaries are not transcripts. Only Conversation 1 includes verbatim quotes in the supplied notes; do not present paraphrases from Conversations 2 or 3 as direct quotes.

## Conversation 1 — Bhairavi Patil

- **Role:** Senior AI Developer, Sia AI
- **Company stage:** Established global consulting and technology services company (201–500 employees)
- **Approximate monthly LLM spend:** ₹25,000–₹50,000/month
- **Verbatim quotes supplied:**
  1. “The challenge isn't just knowing the price per token. It's understanding how many model calls a complete workflow actually makes.”
  2. “In enterprise environments, you can't always choose a model purely based on cost. Reliability, accuracy and response time matter just as much.”
  3. “When you're working with RAG or agentic systems, the context and number of calls can make the cost quite different from what you initially estimated.”
- **Conversation summary:** The discussion focused on why token prices alone do not describe the cost of a production workflow. A complete feature may make multiple model calls, add retrieval and context-management overhead, and retry failed operations. Those factors can make actual spend differ substantially from a simple estimate based on one request and one model call. The enterprise perspective also puts constraints on optimization: price is only one part of a decision, alongside reliability, answer quality, and response time. A less expensive model is not automatically a suitable replacement if it misses the workload's quality needs. RAG and agentic systems make the calculation particularly sensitive to context size and the number of steps. These points support treating the workload—not an isolated token rate—as the unit of analysis.
- **Most surprising point:** A seemingly simple AI feature can have a complicated cost structure once retrieval, multiple model calls, context management, and retries enter the picture.
- **Product implication:** BurnCheck models workload volume and token use, makes quality requirements explicit, and compares optimization levers rather than presenting a provider's token price as the whole answer.

## Conversation 2 — Sarthak Dhawan, Turbo AI

- **Role:** Co-founder
- **Company stage:** Growing AI startup, approximately 10 employees at the time of reporting
- **Approximate monthly LLM spend:** Approximately $20,000/month on AI software-development tools; an unexpected bill approached $30,000 in one month
- **Verbatim quotes:** **Incomplete.** The supplied notes contain takeaways, not three direct quotations. Add only wording confirmed from the conversation; do not turn the paraphrases below into quotes.
- **Conversation summary:** The notes describe a growing startup with meaningful AI-tool spend and one unexpectedly high month. The main concern was not that every large bill is automatically wasteful: an expensive usage mode can create a sharp increase, but the productivity gained may still justify the expense when the output is valuable. The discussion also highlighted that the most capable model is not necessarily needed for every task. This suggests separating workloads by their quality needs and evaluating spend against the work delivered, rather than applying a blanket “cheapest model” rule. The available notes do not include a transcript or exact wording, so these points are recorded as paraphrased takeaways. Before submission, add three verbatim quotations from the actual conversation if they are available.
- **Most surprising point:** The productivity benefit could make substantial AI expenditure worthwhile, even when a bill is unexpectedly high.
- **Product implication:** BurnCheck compares model and usage options against quality requirements; its recommendations should expose trade-offs rather than equate the lowest price with the best choice.

## Conversation 3 — Arun Kumar

- **Role:** Developer and builder of a product analytics tool
- **Company stage:** Product startup
- **Approximate monthly LLM spend:** $4,000–$5,000/month at peak
- **Verbatim quotes:** **Incomplete.** The supplied notes contain takeaways, not three direct quotations. Add only wording confirmed from the conversation; do not turn the paraphrases below into quotes.
- **Conversation summary:** The notes describe inference spend increasing as customers used the product, while revenue and API costs did not grow at the same rate. That mismatch made the cost structure a product sustainability issue, not just a question of which provider had a lower token price. The reported approach to optimization was to experiment with the system architecture as well as consider provider changes. The example illustrates why a cost estimator should help teams reason about workload growth and identify several possible levers, rather than imply that changing vendors alone will solve a scaling problem. The available notes are a summary rather than a transcript and do not preserve exact phrasing. Three direct quotations still need to be added from the original conversation notes or recording before this satisfies the assignment's quote requirement.
- **Most surprising point:** A product can be technically successful and have active customers while still developing an unsustainable cost structure.
- **Product implication:** BurnCheck presents workload-level spend and optimization options; teams still need to pair those estimates with revenue and architectural decisions.
