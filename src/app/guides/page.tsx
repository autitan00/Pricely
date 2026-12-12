import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Clock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Shopping Guides — Pricely",
  description:
    "Practical guides to comparing landed prices and verifying sellers before you buy electronics in the UAE.",
};

const guides = [
  {
    icon: Wallet,
    category: "Smartphones",
    title: "How to compare landed prices in the UAE",
    excerpt:
      "A base price can hide delivery fees, VAT handling and marketplace surcharges. Here is how to read a true total before you buy.",
    read: "5 min read",
  },
  {
    icon: BadgeCheck,
    category: "Buying advice",
    title: "New vs refurbished: what you should actually check",
    excerpt:
      "Warranty coverage, battery health, region locks and returns windows — the four checks that separate a good refurb from a risk.",
    read: "6 min read",
  },
  {
    icon: ShieldCheck,
    category: "Seller trust",
    title: "Reading seller trust scores without the hype",
    excerpt:
      "Business reputation and product authenticity are different signals. Learn how to weigh both when a deal looks too good.",
    read: "4 min read",
  },
  {
    icon: Sparkles,
    category: "Laptops",
    title: "When UAE electronics prices actually drop",
    excerpt:
      "Launch cycles, GITEX promotions and back-to-school windows — a simple calendar for timing your next tech purchase.",
    read: "3 min read",
  },
];

export default function GuidesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
          <BookOpen className="size-3.5" />
          Shopping Guides
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          Buy smarter, not just cheaper
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Short, practical guides on comparing total prices and checking who you&apos;re
          buying from. Written for UAE electronics shoppers.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {guides.map((guide) => (
          <article
            key={guide.title}
            className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-28px_rgba(15,23,42,0.4)] sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-electric-soft text-electric">
                <guide.icon className="size-5" />
              </span>
              <Badge
                variant="outline"
                className="border-line bg-mist text-[10px] font-medium text-slate-500"
              >
                Sample guide
              </Badge>
            </div>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-electric">
              {guide.category}
            </p>
            <h2 className="mt-1 text-base font-semibold leading-snug text-navy">
              {guide.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{guide.excerpt}</p>
            <div className="mt-auto flex items-center justify-between gap-3 pt-5">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <Clock className="size-3.5" />
                {guide.read}
              </span>
              <Link
                href={`/search?category=${encodeURIComponent(guide.category === "Buying advice" || guide.category === "Seller trust" ? "Smartphones" : guide.category)}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-electric hover:text-electric-dark"
              >
                Compare prices <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-blue-100 bg-electric-soft px-4 py-3 text-[11px] leading-relaxed text-navy-muted">
        <span className="font-semibold text-navy">Prototype note:</span> these guides are
        illustrative placeholders. Full articles, editorial standards and bylines are not part
        of this demo build.
      </div>
    </div>
  );
}
