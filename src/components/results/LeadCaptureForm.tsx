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
  const hasNetCostIncrease = report.totalMonthlySavings < 0;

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
    "flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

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
      <Card className="rounded-sm border-border bg-muted">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 text-savings">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <CardTitle className="text-lg">
              {isLowSavings
                ? "Snapshot saved. Price alerts are on."
                : "Report saved & public link ready"}
            </CardTitle>
          </div>
          <CardDescription className="text-muted-foreground">
            {saved.emailSent
              ? `We emailed your report link to ${email}. Your email and company name are not included in the public URL.`
              : saved.emailNote ||
                "Your public report link is ready below. It does not include your email or company name."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="saved-share-url" className="text-foreground">
              Public report link
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="saved-share-url"
                readOnly
                value={saved.publicUrl}
                className="bg-white font-mono text-xs text-foreground"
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
                        className="mr-1.5 h-4 w-4 text-savings"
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
            <div className="flex items-start gap-3 border border-border bg-card p-4">
              <Calendar
                className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-foreground">
                  Meterline walkthrough requested (
                  {formatUsd(report.totalMonthlySavings)}/mo opportunity)
                </p>
                <p className="text-muted-foreground">
                  You asked for a 15-minute review of committed-capacity pricing.
                  The Meterline team would follow up to schedule it.
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSaved(null)}
            className="text-xs font-medium text-savings underline underline-offset-2 hover:text-foreground"
          >
            Save another copy or change email
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-sm border-border bg-card">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          {isLowSavings ? (
            <Bell className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          ) : (
            <Mail className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          )}
          <CardTitle className="text-lg text-foreground">
            {isLowSavings
              ? "Get price-drop alerts for this stack"
              : isHighSavings
                ? `Save the ${formatUsd(report.totalAnnualSavings)}/yr report and request a call`
                : hasNetCostIncrease
                  ? "Save your quality-target estimate"
                : "Save a shareable report"}
          </CardTitle>
        </div>
        <CardDescription className="text-muted-foreground">
          {isLowSavings
            ? "We’ll email a copy and let you know if prices change for the models in this estimate. Your email and company name stay private."
            : hasNetCostIncrease
              ? `We’ll email this estimate. Meeting the selected quality requirements adds ${formatUsd(Math.abs(report.totalMonthlySavings))}/month after the modeled optimization levers.`
            : "We’ll email the report and create a public link. The link does not include your email or company name."}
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

          <div className="grid gap-4 border-y border-border py-5 sm:grid-cols-2">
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
                <span                 className="text-xs font-normal text-muted-foreground">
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
                <span                 className="text-xs font-normal text-muted-foreground">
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
                <span                 className="text-xs font-normal text-muted-foreground">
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
            <label className="flex cursor-pointer items-start gap-2.5 border border-border bg-muted p-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={wantsCall}
                onChange={(e) => setWantsCall(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border accent-primary"
              />
              <span>
                <strong>Yes, offer me a 15-min call with Meterline</strong> to
                review committed-use capacity pricing on my{" "}
                {formatUsd(report.totalMonthlySavings)}/mo opportunity.
              </span>
            </label>
          )}

          {isStale && (
            <p className="text-xs font-medium text-burn">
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
            <p className="text-xs text-muted-foreground">
              Your email, company, and role are not shown on the public link.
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
