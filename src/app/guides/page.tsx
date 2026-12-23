import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Calculator,
  Clock,
  ShieldAlert,
  Store,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { guides, type GuideIconKey } from "@/lib/guides";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "UAE Electronics Shopping Guides",
  description:
    "Practical guides to UAE warranties, true landed cost, spotting suspicious online stores and choosing between marketplaces and independent shops.",
  path: "/guides",
});

const guideIcons: Record<GuideIconKey, typeof BookOpen> = {
  warranty: BadgeCheck,
  calculator: Calculator,
  shield: ShieldAlert,
  store: Store,
};

export default function GuidesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
          <BookOpen className="size-3.5" />
          UAE Shopping Guides
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          Buy smarter, not just cheaper
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Practical, plain-English guides to warranties, true landed cost, seller checks and
          choosing where to buy electronics in the UAE.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {guides.map((guide) => {
          const Icon = guideIcons[guide.icon];
          return (
            <article
              key={guide.slug}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-28px_rgba(15,23,42,0.4)]"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-mist">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={guide.coverImage}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-2 right-3 rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-medium text-white/90">
                  {guide.coverCredit}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-electric-soft text-electric">
                    <Icon className="size-5" />
                  </span>
                  <Badge
                    variant="outline"
                    className="border-line bg-mist text-[10px] font-medium text-slate-500"
                  >
                    {guide.category}
                  </Badge>
                </div>
                <h2 className="mt-4 text-base font-semibold leading-snug text-navy">
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="transition-colors hover:text-electric"
                  >
                    {guide.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  {guide.excerpt}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock className="size-3.5" />
                    {guide.readMinutes} min read
                  </span>
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-electric hover:text-electric-dark"
                  >
                    Read guide <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col gap-4 rounded-xl border border-line bg-mist/60 px-4 py-4 text-[11px] leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl">
          <span className="font-semibold text-navy">Editorial note:</span> these guides are
          general shopping education, not legal, tax or financial advice. Customs and VAT
          rules can change — confirm current charges with the retailer, courier or official
          UAE channels before paying.
        </p>
        <Link
          href="/trust-check"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-navy transition-colors hover:border-electric/40 hover:text-electric"
        >
          Check a store <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
