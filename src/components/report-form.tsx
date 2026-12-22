"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Flag, Info, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "pricely:reports";

const reportTypes = [
  { value: "Wrong price", hint: "The listed price or shipping cost looks incorrect." },
  { value: "Broken link", hint: "The retailer link doesn't open the right product." },
  { value: "Suspicious seller", hint: "The store or offer looks misleading or unsafe." },
  { value: "Product details wrong", hint: "Wrong model, storage, condition or warranty." },
  { value: "Other", hint: "Anything else that needs a look." },
] as const;

type ReportType = (typeof reportTypes)[number]["value"];

type StoredReport = {
  id: string;
  type: string;
  reference: string;
  details: string;
  createdAt: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Dubai",
});

function isValidReport(value: unknown): value is StoredReport {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<StoredReport>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.type === "string" &&
    typeof candidate.details === "string" &&
    typeof candidate.createdAt === "string"
  );
}

export function ReportForm() {
  const [type, setType] = useState<ReportType>("Wrong price");
  const [reference, setReference] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<StoredReport | null>(null);
  const [reports, setReports] = useState<StoredReport[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setReports(parsed.filter(isValidReport).slice(0, 20));
        }
      }
    } catch {
      // ignore malformed or unavailable storage
    }
    setReady(true);
  }, []);

  const persist = (next: StoredReport[]) => {
    setReports(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage may be unavailable — keep the in-memory list for this session
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedDetails = details.trim();
    if (trimmedDetails.length < 10) {
      setError("Please add at least 10 characters so we can understand the issue.");
      return;
    }

    const report: StoredReport = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      reference: reference.trim().slice(0, 300),
      details: trimmedDetails.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };

    const next = [report, ...reports].slice(0, 20);
    persist(next);
    setSubmitted(report);
    setError(null);
    setType("Wrong price");
    setReference("");
    setDetails("");
    toast.success("Report saved on this device", {
      description: "Nothing was sent — this prototype stores reports locally in your browser.",
    });
  };

  const clearReports = () => {
    persist([]);
    setSubmitted(null);
    toast("Saved reports cleared from this browser");
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-600">
          <Flag className="size-3.5" />
          Report an issue
        </p>
        <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-navy sm:text-xl">
          What did you notice?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          Wrong price, broken retailer link or a seller that looks off — tell us the basics.
          Accurate reports help every UAE shopper.
        </p>

        {submitted ? (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold">Report saved on this device</p>
              <p className="mt-0.5">
                {submitted.type}
                {submitted.reference ? ` · ${submitted.reference}` : ""} ·{" "}
                {dateFormatter.format(new Date(submitted.createdAt))} GST. Nothing was sent
                to Pricely — this prototype keeps reports in your browser only.
              </p>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-xs font-semibold text-navy">
              What kind of issue is it?
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {reportTypes.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors",
                    type === option.value
                      ? "border-electric/40 bg-electric-soft text-navy"
                      : "border-line bg-white text-slate-600 hover:bg-mist",
                  )}
                >
                  <input
                    type="radio"
                    name="report-type"
                    value={option.value}
                    checked={type === option.value}
                    onChange={() => setType(option.value)}
                    className="mt-0.5 size-3.5 shrink-0 accent-electric"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">{option.value}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                      {option.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="report-reference"
              className="text-xs font-semibold text-navy"
            >
              Store, product or link{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <Input
              id="report-reference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="e.g. noon.com · iPhone 16 128GB or a product URL"
              maxLength={300}
              className="mt-1.5 h-10 border-line bg-white text-sm text-navy shadow-none focus-visible:border-electric"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="report-details" className="text-xs font-semibold text-navy">
                What&apos;s wrong?
              </label>
              <span className="text-[10px] tabular-nums text-slate-400">
                {details.length}/1000
              </span>
            </div>
            <Textarea
              id="report-details"
              value={details}
              onChange={(event) => {
                setDetails(event.target.value);
                setError(null);
              }}
              placeholder="Tell us what you saw — for example: the retailer now shows AED 3,499 instead of AED 3,199, or the link leads to a different storage size."
              maxLength={1000}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "report-details-error" : undefined}
              className="mt-1.5 min-h-[110px] border-line bg-white text-sm text-slate-700 shadow-none focus-visible:border-electric"
            />
            {error ? (
              <p
                id="report-details-error"
                className="mt-1.5 text-[11px] font-medium text-red-600"
              >
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-electric-soft p-3.5 text-[11px] leading-relaxed text-navy-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-electric" />
            <span>
              <span className="font-semibold text-navy">Prototype note:</span> this form
              does not send anything to Pricely. Submissions are saved locally in this
              browser under <span className="font-mono text-[10px]">pricely:reports</span>{" "}
              (last 20 reports). Do not include personal or payment details.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              className="h-10 gap-1.5 rounded-lg bg-electric px-5 text-sm font-semibold text-white hover:bg-electric-dark"
            >
              <Flag className="size-4" />
              Save report on this device
            </Button>
            <span className="text-[11px] text-slate-400">
              No account needed · stored locally
            </span>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              On this device
            </p>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-navy">
              Saved reports ({ready ? reports.length : "…"})
            </h2>
          </div>
          {ready && reports.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearReports}
              className="h-8 gap-1.5 border-line bg-white text-xs font-medium text-slate-500 shadow-none hover:bg-mist hover:text-red-600"
            >
              <Trash2 className="size-3.5" />
              Clear saved reports
            </Button>
          ) : null}
        </div>

        {!ready ? (
          <div className="mt-4 h-20 animate-pulse rounded-xl border border-line bg-mist/60" />
        ) : reports.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-line bg-mist/40 px-4 py-6 text-xs leading-relaxed text-slate-500">
            No reports saved in this browser yet. Anything you submit above will appear here
            so you can review it before a live backend is connected.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
            {reports.map((report) => (
              <li key={report.id} className="p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-line bg-mist px-2 py-0.5 text-[10px] font-semibold text-navy">
                    {report.type}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {dateFormatter.format(new Date(report.createdAt))} GST
                  </span>
                </div>
                {report.reference ? (
                  <p className="mt-2 break-words text-[11px] font-medium text-slate-600">
                    {report.reference}
                  </p>
                ) : null}
                <p className="mt-1.5 break-words text-xs leading-relaxed text-slate-500">
                  {report.details}
                </p>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 size-3 shrink-0 text-slate-400" />
          These reports stay in this browser and are never uploaded. Clearing site data or
          using the button above removes them.
        </p>
      </section>
    </div>
  );
}
