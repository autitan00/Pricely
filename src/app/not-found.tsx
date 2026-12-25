import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <span className="grid size-14 place-items-center rounded-lg bg-mist text-electric-dark">
        <Compass className="size-7" />
      </span>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
        404 · Page not found
      </p>
      <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
        This comparison isn&apos;t in the sample catalogue
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        The product or page you&apos;re looking for doesn&apos;t exist in this prototype. Try
        browsing the UAE electronics comparisons instead.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild className="gap-2 bg-electric-dark text-white hover:bg-electric-dark">
          <Link href="/search">
            Browse comparisons <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="border-line bg-white text-navy hover:bg-mist"
        >
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
