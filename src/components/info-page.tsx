import type { ReactNode } from "react";
import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

export function InfoPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{intro}</p>
      </header>
      <div className="mt-6 space-y-5">{children}</div>
    </div>
  );
}

export function InfoSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-line bg-white p-5 sm:p-6",
        className,
      )}
    >
      <h2 className="text-base font-semibold tracking-tight text-navy sm:text-lg">
        {title}
      </h2>
      <div className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-slate-600">
        {children}
      </div>
    </section>
  );
}

export function InfoNote({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: "blue" | "amber" | "slate";
}) {
  const toneClass =
    tone === "amber"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : tone === "slate"
        ? "border-line bg-mist/60 text-slate-600"
        : "border-blue-100 bg-electric-soft text-navy-muted";

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl border px-4 py-3 text-[11px] leading-relaxed sm:text-xs",
        toneClass,
      )}
    >
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
