"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Info,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  buildTrustCheckLinks,
  parseTrustTarget,
  safetyChecklist,
  summarizeChecklist,
  type TrustCheckLink,
} from "@/lib/trust-check";

const EXAMPLES = ["example-shop.ae", "https://example-shop.ae/deals", "Unfamiliar Tech Trading"];

const linkIcons: Record<TrustCheckLink["id"], typeof ShieldCheck> = {
  trustpilot: BadgeCheck,
  "trustpilot-search": Search,
  google: Search,
  whois: Clock,
  safebrowsing: ShieldCheck,
};

const toneStyles = {
  empty: {
    bar: "bg-slate-300",
    badge: "border-line bg-mist text-slate-600",
    label: "Waiting for checks",
  },
  low: {
    bar: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    label: "Several gaps",
  },
  partial: {
    bar: "bg-electric",
    badge: "border-blue-100 bg-electric-soft text-electric",
    label: "Some checks confirmed",
  },
  strong: {
    bar: "bg-emerald-500",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    label: "All checklist items ticked",
  },
} as const;

export function TrustCheckTool() {
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<string[]>([]);

  const target = useMemo(() => parseTrustTarget(input), [input]);
  const links = useMemo(
    () => (target ? buildTrustCheckLinks(target) : []),
    [target],
  );
  const summary = useMemo(() => summarizeChecklist(checked), [checked]);
  const tone = toneStyles[summary.tone];

  const toggleCheck = (id: string, next: boolean) => {
    setChecked((current) =>
      next ? Array.from(new Set([...current, id])) : current.filter((item) => item !== id),
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <section className="relative overflow-hidden rounded-2xl bg-navy px-5 py-7 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_70%_80%_at_15%_-10%,rgba(37,99,235,0.5),transparent_65%)]"
        />
        <div className="relative">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-300">
            <ShieldCheck className="size-3.5" />
            Trust Check
          </p>
          <h1 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Check any store before you pay
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Paste a website address or type a store name. We&apos;ll build instant links to
            public Trustpilot, Google, WHOIS and Safe Browsing checks for that exact target —
            without fetching or scanning the site for you.
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (target) {
                document
                  .getElementById("trust-results")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }}
            className="mt-6 rounded-xl bg-white p-2 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.6)]"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Globe className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <label htmlFor="trust-check-input" className="sr-only">
                  Store website URL or store name
                </label>
                <Input
                  id="trust-check-input"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="e.g. cheap-electronics-store.ae or a store name"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-11 w-full border-0 bg-transparent pl-9 pr-3 text-base text-navy shadow-none placeholder:text-slate-400 focus-visible:ring-0 md:text-sm"
                />
              </div>
              <Button
                type="submit"
                disabled={!target}
                className="h-11 shrink-0 gap-2 rounded-lg bg-electric px-5 text-sm font-semibold text-white hover:bg-electric-dark"
              >
                <Search className="size-4" />
                Check store
              </Button>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-slate-400">
            <span>Try an example:</span>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setInput(example)}
                className="max-w-full truncate rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-left text-[11px] text-slate-200 transition-colors hover:border-blue-400/40 hover:bg-white/10"
              >
                {example}
              </button>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
            <Info className="mt-0.5 size-3.5 shrink-0 text-blue-300" />
            Parsing happens in your browser. Pricely never requests, scrapes or stores the
            website you paste.
          </p>
        </div>
      </section>

      <div id="trust-results" className="scroll-mt-24">
        {target ? (
          <section className="mt-6 rounded-2xl border border-line bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
                  Public checks for
                </p>
                <h2 className="mt-1 break-words text-lg font-semibold tracking-tight text-navy sm:text-xl">
                  {target.label}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {target.kind === "domain"
                    ? "Website detected — direct domain lookups are available below."
                    : "Treated as a store name. Add the store's website for exact WHOIS and Safe Browsing links."}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                  target.kind === "domain"
                    ? "border-blue-100 bg-electric-soft text-electric"
                    : "border-line bg-mist text-slate-600",
                )}
              >
                {target.kind === "domain" ? (
                  <Globe className="size-3.5" />
                ) : (
                  <Store className="size-3.5" />
                )}
                {target.kind === "domain" ? "Website domain" : "Store name"}
              </span>
            </div>

            {target.kind === "name" ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[11px] leading-relaxed text-amber-900">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  <span className="font-semibold">Tip:</span> replacing the store name with
                  its website (for example{" "}
                  <span className="font-mono text-[10px]">shop-name.ae</span>) unlocks exact
                  Trustpilot, WHOIS and Safe Browsing lookups.
                </span>
              </div>
            ) : null}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {links.map((link) => {
                const Icon = linkIcons[link.id];
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-w-0 items-start gap-3 rounded-xl border border-line bg-white p-4 transition-all hover:border-electric/40 hover:bg-electric-soft/40 hover:shadow-[0_14px_34px_-26px_rgba(15,23,42,0.5)]"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-electric-soft text-electric">
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-navy">
                          {link.label}
                        </span>
                        {link.exact ? (
                          <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
                            Exact
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                        {link.description}
                      </span>
                      <span className="mt-2 flex items-center gap-1 text-[11px] font-medium text-electric">
                        <span className="truncate">{link.host}</span>
                        <ExternalLink className="size-3 shrink-0" />
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>

            <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
              <Info className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
              These buttons open third-party sites in a new tab. Pricely does not control
              their results and does not fetch the store&apos;s website itself.
            </p>
          </section>
        ) : (
          <section className="mt-6 rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-electric-soft text-electric">
              <Globe className="size-6" />
            </span>
            <h2 className="mt-3 text-base font-semibold text-navy">
              Paste a store URL or name to begin
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
              No account, no server lookup. Once you type or paste something, the exact
              public verification links appear here instantly.
            </p>
          </section>
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-2xl border border-line bg-white p-4 sm:p-6">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
            <CheckCircle2 className="size-3.5" />
            Store Safety Checklist
          </p>
          <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-navy sm:text-xl">
            What to confirm before you pay
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Tick each item you have personally verified on the retailer&apos;s website, on
            its invoice or in writing with support. This checklist is a prompt for your own
            checks, not a Pricely rating.
          </p>

          <ul className="mt-4 space-y-2">
            {safetyChecklist.map((item) => {
              const isChecked = checked.includes(item.id);
              return (
                <li key={item.id}>
                  <label
                    htmlFor={`trust-check-${item.id}`}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                      isChecked
                        ? "border-electric/30 bg-electric-soft/50"
                        : "border-line bg-white hover:bg-mist",
                    )}
                  >
                    <Checkbox
                      id={`trust-check-${item.id}`}
                      checked={isChecked}
                      onCheckedChange={(value) => toggleCheck(item.id, Boolean(value))}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block text-sm font-medium leading-snug",
                          isChecked ? "text-navy" : "text-slate-700",
                        )}
                      >
                        {item.label}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                        {item.hint}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="flex min-w-0 flex-col gap-5">
          <section
            aria-live="polite"
            className="rounded-2xl border border-line bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                User Check Summary
              </p>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                  tone.badge,
                )}
              >
                {tone.label}
              </span>
            </div>
            <p className="mt-3 text-xl font-semibold tracking-tight text-navy">
              {summary.headline}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {summary.detail}
            </p>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-mist ring-1 ring-line">
              <div
                className={cn("h-full rounded-full transition-all", tone.bar)}
                style={{
                  width: `${Math.round((summary.checked / summary.total) * 100)}%`,
                }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {summary.checked} of {summary.total} checklist items ticked by you
            </p>

            {summary.remaining.length > 0 ? (
              <div className="mt-4 rounded-xl border border-line bg-mist/60 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Still to confirm
                </p>
                <ul className="mt-2 space-y-1.5">
                  {summary.remaining.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                    >
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>
                <span className="font-semibold">Not a safety verdict.</span> This summary is
                computed on your device from the boxes you tick. It is not a Pricely score,
                a Trustpilot rating or a guarantee that a store is safe.
              </span>
            </div>

            {checked.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setChecked([])}
                className="mt-4 h-9 gap-1.5 border-line bg-white text-xs font-medium text-slate-600 hover:bg-mist hover:text-navy"
              >
                <RotateCcw className="size-3.5" />
                Reset checklist
              </Button>
            ) : null}
          </section>

          <section className="rounded-2xl border border-blue-100 bg-electric-soft p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
              <Store className="size-3.5" />
              Reputation vs. product authenticity
            </p>
            <p className="mt-2 text-xs leading-relaxed text-navy-muted">
              A store&apos;s reviews describe how people found the shopping experience —
              delivery speed, communication and returns. They do not prove that the item is
              official UAE stock, that it carries a manufacturer warranty, or that it is
              genuine. A well-reviewed shop can still sell grey imports or seller-warranty
              stock.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-navy-muted">
              Treat store reputation and individual product authenticity as two separate
              checks. On Pricely, use the warranty badge and the ShopTrust seller drawer on
              every offer alongside the external checks above.
            </p>
          </section>
        </aside>
      </div>

      <div className="mt-5 flex items-start gap-2 rounded-xl border border-line bg-mist/60 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
        <Info className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
        <p>
          <span className="font-semibold text-navy">No scraping, no fake scores:</span> the
          Trust Check tool does not query the store&apos;s website, and Pricely does not
          invent a Trustpilot rating or certification for any retailer. Always confirm
          details on the retailer&apos;s own site before paying.
        </p>
      </div>
    </div>
  );
}
