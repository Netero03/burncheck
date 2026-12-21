import type { Metadata } from "next";
import Link from "next/link";
import { BurnCheckClient } from "@/components/calculator/BurnCheckClient";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const metadata: Metadata = {
  title: "BurnCheck by Meterline — LLM API Spend Audit",
  description:
    "Estimate monthly LLM API costs from your workloads and compare model and usage options.",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="BurnCheck home">
            <span className="flex h-8 w-8 items-center justify-center bg-foreground font-mono text-sm font-bold text-background">
              B
            </span>
            <span className="text-sm font-bold tracking-tight">
              BurnCheck <span className="font-normal text-muted-foreground">/ Meterline</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <BurnCheckClient />
      </main>

      <footer className="mt-12 border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
            <p>Provider list prices checked Dec 16, 2026. Actual bills vary with prompt sizes and traffic.</p>
            <p>18 models across 6 providers. No login required.</p>
          </div>
          <p>Meterline is a fictional company created for the Credex Round 1 assignment.</p>
        </div>
      </footer>
    </div>
  );
}
