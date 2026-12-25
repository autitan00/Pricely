import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  ChevronRight,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Store,
} from "lucide-react";

import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import {
  getGuide,
  getRelatedGuides,
  guides,
  type GuideIconKey,
} from "@/lib/guides";
import { createMetadata, guideSchema } from "@/lib/seo";

const guideIcons: Record<GuideIconKey, typeof ShieldCheck> = {
  warranty: BadgeCheck,
  calculator: Calculator,
  shield: ShieldAlert,
  store: Store,
};

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) {
    return {
      title: "Shopping guide not found",
      robots: { index: false, follow: false },
    };
  }
  return createMetadata({
    title: guide.title,
    description: guide.excerpt,
    path: `/guides/${guide.slug}`,
    type: "article",
  });
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const Icon = guideIcons[guide.icon];
  const related = getRelatedGuides(guide);

  return (
    <>
      <JsonLd data={guideSchema(guide)} />
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500"
        >
        <Link href="/" className="transition-colors hover:text-navy">
          Home
        </Link>
        <ChevronRight className="size-3 shrink-0 text-slate-300" />
        <Link href="/guides" className="transition-colors hover:text-navy">
          Shopping Guides
        </Link>
        <ChevronRight className="size-3 shrink-0 text-slate-300" />
        <span className="truncate text-slate-400">{guide.title}</span>
      </nav>

      <header className="mt-4 rounded-lg border border-line bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-1 text-[11px] font-semibold text-electric-dark">
            <Icon className="size-3.5" />
            {guide.category}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Clock className="size-3.5" />
            {guide.readMinutes} min read
          </span>
          <span className="text-[11px] text-slate-400">Updated {guide.updated}</span>
        </div>
        <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-navy sm:text-[2rem]">
          {guide.title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
          {guide.excerpt}
        </p>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="min-w-0">
          <section className="rounded-lg border border-blue-100 bg-mist p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
              <BadgeCheck className="size-3.5" />
              Key takeaways
            </p>
            <ul className="mt-3 space-y-2">
              {guide.takeaways.map((takeaway) => (
                <li
                  key={takeaway}
                  className="flex items-start gap-2 text-xs leading-relaxed text-navy-muted sm:text-sm"
                >
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
                  <span>{takeaway}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-5 space-y-5">
            {guide.sections.map((section) => (
              <section
                key={section.heading}
                className="rounded-lg border border-line bg-white p-5 sm:p-6"
              >
                <h2 className="text-lg font-semibold tracking-tight text-navy sm:text-xl">
                  {section.heading}
                </h2>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

                {section.bullets ? (
                  <ul className="mt-4 space-y-2 rounded-md border border-line bg-mist/50 p-4">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 sm:text-sm"
                      >
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {section.callout ? (
                  <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 sm:text-sm">
                    <p className="font-semibold">{section.callout.title}</p>
                    <p className="mt-1">{section.callout.body}</p>
                  </div>
                ) : null}
              </section>
            ))}
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-md border border-line bg-mist/60 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-electric-dark" />
            <p>
              <span className="font-semibold text-navy">General guidance only:</span> this
              article is shopping education, not legal, tax or financial advice. Final
              prices, stock, warranty terms and import charges are confirmed on the
              retailer&apos;s own site or with the courier before you pay.
            </p>
          </div>
        </article>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-lg border border-line bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
              Put it into practice
            </p>
            <h2 className="mt-1.5 text-sm font-semibold text-navy">
              Compare live UAE prices
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Search any model to see offers ranked by total landed cost, with warranty
              badges on every listing.
            </p>
            <Button
              asChild
              className="mt-3 h-9 w-full gap-1.5 rounded-lg bg-electric-dark text-xs font-semibold text-white hover:bg-electric-dark"
            >
              <Link href="/search">
                Compare prices <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </section>

          <section className="rounded-lg border border-line bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
              Not sure about a store?
            </p>
            <h2 className="mt-1.5 text-sm font-semibold text-navy">
              Run a free Trust Check
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Paste any website or store name for Trustpilot, WHOIS, Safe Browsing and a
              self-guided safety checklist.
            </p>
            <Button
              asChild
              variant="outline"
              className="mt-3 h-9 w-full gap-1.5 rounded-lg border-line bg-white text-xs font-semibold text-navy shadow-none hover:bg-mist"
            >
              <Link href="/trust-check">
                <ShieldCheck className="size-3.5" />
                Check any website
              </Link>
            </Button>
          </section>

          {related.length > 0 ? (
            <section className="rounded-lg border border-line bg-mist/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Keep reading
              </p>
              <ul className="mt-2.5 space-y-2.5">
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/guides/${item.slug}`}
                      className="group flex items-start gap-2 text-xs font-medium leading-snug text-navy transition-colors hover:text-electric-dark"
                    >
                      <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-electric-dark" />
                      <span>{item.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <Link
            href="/guides"
            className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-electric-dark hover:text-electric-dark"
          >
            ← All shopping guides
          </Link>
        </aside>
      </div>
    </div>
    </>
  );
}
