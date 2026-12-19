"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { WorkloadCostReport, formatUsd } from "@/lib/cost-engine";
import { SPEND_BAND_OPTIONS } from "@/lib/report-schema";
import { WorkloadLine } from "@/types/workload";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LeadCaptureFormProps {
  lines: WorkloadLine[];
  report: WorkloadCostReport;
  isStale?: boolean;
}

interface SavedState {
  id: string;
  publicUrl: string;
  emailSent: boolean;
  emailNote?: string;
  wantsCall: boolean;
}

export function LeadCaptureForm({
  lines,
  report,
  isStale = false,
}: LeadCaptureFormProps) {
  const isHighSavings = report.savingsBand === "high_meterline_cta";
  const isLowSavings = report.savingsBand === "low_already_efficient";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [wantsCall, setWantsCall] = useState(isHighSavings);
  const [website, setWebsite] = useState(""); // honeypot

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedState | null>(null);
  const [copied, setCopied] = useState(false);

  const selectClassName =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStale || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          spendBand,
          wantsCall: isHighSavings ? wantsCall : false,
          website,
          lines,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMessage(
          data?.message || "Could not save your report. Please try again.",
        );
        return;
      }

      setSaved({
        id: data.id,
        publicUrl: data.publicUrl,
        emailSent: Boolean(data.emailSent),
        emailNote:
          typeof data.emailNote === "string" ? data.emailNote : undefined,
        wantsCall: isHighSavings && wantsCall,
      });
    } catch {
      setErrorMessage(
        "Network error while saving your report. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    if (!saved) return;
    try {
      await navigator.clipboard.writeText(saved.publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in some contexts; user can still copy from input
    }
  };

  if (saved) {
    return (
      <Card className="border-emerald-300 bg-emerald-50/70">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 text-emerald-900">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <CardTitle className="text-lg">
              {isLowSavings
                ? "Snapshot saved & price-drop alerts enabled"
                : "Report saved & public link ready"}
            </CardTitle>
          </div>
          <CardDescription className="text-emerald-900/90">
            {saved.emailSent
              ? `We emailed your report link to ${email}. Your email and company name are stripped from the public URL.`
              : saved.emailNote ||
                "Your public shareable link is ready below. Email and company name are stripped."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="saved-share-url" className="text-emerald-950">
              Public shareable URL (safe to post on X, Slack, or HN)
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="saved-share-url"
                readOnly
                value={saved.publicUrl}
                className="bg-white font-mono text-xs text-slate-900"
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyLink}
                  className="bg-white"
                >
                  {copied ? (
                    <>
                      <Check
                        className="mr-1.5 h-4 w-4 text-emerald-700"
                        aria-hidden="true"
                      />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </Button>
                <Link
                  href={`/report/${saved.id}`}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Open report
                  <ExternalLink className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {isHighSavings && saved.wantsCall && (
            <div className="flex items-start gap-3 rounded-lg border border-emerald-300 bg-white p-4">
              <Calendar
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-slate-950">
                  Meterline walkthrough requested (
                  {formatUsd(report.totalMonthlySavings)}/mo opportunity)
                </p>
                <p className="text-slate-700">
                  We noted your interest in a 15-minute committed-capacity
                  review. In production, this links directly to the Meterline
                  team&apos;s booking calendar.
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSaved(null)}
            className="text-xs font-medium text-emerald-900 underline underline-offset-2 hover:text-emerald-950"
          >
            Save another copy or change email
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-300 bg-white">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          {isLowSavings ? (
            <Bell className="h-5 w-5 text-slate-700" aria-hidden="true" />
          ) : (
            <Mail className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          )}
          <CardTitle className="text-lg text-slate-950">
            {isLowSavings
              ? "Tell me when prices drop for my stack"
              : isHighSavings
                ? `Save this ${formatUsd(report.totalAnnualSavings)}/yr report & talk to Meterline`
                : "Save & get a shareable report link"}
          </CardTitle>
        </div>
        <CardDescription className="text-slate-600">
          {isLowSavings
            ? "We'll email your baseline link and flag you if providers drop pricing on the models you use. Email and company name are never shown publicly."
            : "We'll email your report and generate a public link with a preview card. Your email and company name are stripped from the public URL."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Honeypot — hidden from screen readers and keyboard users */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="lead-website">Leave this blank</label>
            <input
              id="lead-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="lead-email">
                Work email <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lead-email"
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-company">
                Company name{" "}
                <span className="text-xs font-normal text-slate-500">
                  (optional)
                </span>
              </Label>
              <Input
                id="lead-company"
                type="text"
                autoComplete="organization"
                maxLength={120}
                placeholder="Acme Labs"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-role">
                Role{" "}
                <span className="text-xs font-normal text-slate-500">
                  (optional)
                </span>
              </Label>
              <Input
                id="lead-role"
                type="text"
                autoComplete="organization-title"
                maxLength={120}
                placeholder="CTO / Founding Engineer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="lead-spend-band">
                Monthly LLM spend band{" "}
                <span className="text-xs font-normal text-slate-500">
                  (optional)
                </span>
              </Label>
              <select
                id="lead-spend-band"
                className={selectClassName}
                value={spendBand}
                onChange={(e) => setSpendBand(e.target.value)}
              >
                <option value="">Select spend band...</option>
                {SPEND_BAND_OPTIONS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isHighSavings && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-950">
              <input
                type="checkbox"
                checked={wantsCall}
                onChange={(e) => setWantsCall(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-emerald-400 accent-emerald-700"
              />
              <span>
                <strong>Yes, offer me a 15-min call with Meterline</strong> to
                review committed-use capacity pricing on my{" "}
                {formatUsd(report.totalMonthlySavings)}/mo opportunity.
              </span>
            </label>
          )}

          {isStale && (
            <p className="text-xs font-medium text-amber-800">
              You edited a workload above — click &ldquo;Recalculate now&rdquo;
              first so your saved report matches the numbers on screen.
            </p>
          )}

          {errorMessage && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Couldn&apos;t save report</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-600">
              Public links never expose your email, company, or role.
            </p>
            <Button type="submit" disabled={isSubmitting || isStale} size="lg">
              {isSubmitting ? (
                <>
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Saving...
                </>
              ) : isLowSavings ? (
                "Sign up for price-drop alerts"
              ) : isHighSavings ? (
                "Save Report & Create Link"
              ) : (
                "Email Report & Create Link"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
