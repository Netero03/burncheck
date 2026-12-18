import type { Metadata } from "next";
import { BurnCheckClient } from "@/components/calculator/BurnCheckClient";

export const metadata: Metadata = {
  title: "BurnCheck by Meterline — Free LLM API Cost Optimizer",
  description:
    "Compare 18 models across 6 providers using deterministic math. Spot missed caching, batch, and routing savings in seconds—no signup required.",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/60 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-sm font-bold text-emerald-400">
              B
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-slate-950">
                BurnCheck
              </span>
              <span className="text-xs font-medium text-slate-600">
                by Meterline
              </span>
            </div>
          </div>

          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
            18 models · 6 providers · No login
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 space-y-3 text-center sm:mb-10">
          <p className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            Free LLM API Audit Tool
          </p>
          <h1 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Cut your LLM API bill without guessing
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 sm:text-lg">
            Compare 18 models across 6 providers using deterministic math. Spot missed caching, batch, and routing savings in seconds—no signup required.
          </p>
        </div>

        <BurnCheckClient />
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-center text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <p>
            Pricing verified Dec 16, 2026 from official OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq docs.
          </p>
          <p>
            Meterline is a fictional company created for the Credex Round 1 assignment.
          </p>
        </div>
      </footer>
    </div>
  );
}