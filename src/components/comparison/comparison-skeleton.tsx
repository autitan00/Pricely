import { Skeleton } from "@/components/ui/skeleton";

/** Loading skeleton that mirrors the product comparison layout. */
export function ComparisonSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-14" />
        <Skeleton className="h-3 w-3 rounded-full" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-3 rounded-full" />
        <Skeleton className="h-3 w-28" />
      </div>

      <div className="mt-4 grid gap-7 rounded-2xl border border-line bg-white p-5 sm:p-7 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-9">
        <Skeleton className="aspect-[4/3] w-full rounded-xl sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[320px]" />
        <div>
          <div className="flex gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
          <Skeleton className="mt-4 h-8 w-4/5" />
          <Skeleton className="mt-2 h-8 w-2/3" />
          <Skeleton className="mt-3 h-3.5 w-full" />
          <Skeleton className="mt-1.5 h-3.5 w-4/5" />
          <Skeleton className="mt-4 h-9 w-full max-w-md rounded-lg" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <div className="mt-6 flex items-end justify-between gap-4 rounded-xl border border-line bg-mist/60 p-4">
            <div>
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-9 w-40" />
              <Skeleton className="mt-2 h-3 w-48" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Skeleton className="h-6 w-64" />
            <Skeleton className="mt-2 h-3.5 w-80 max-w-full" />
          </div>
          <Skeleton className="h-6 w-36 rounded-full" />
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
            <Skeleton className="h-9 w-52 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
            <Skeleton className="h-9 w-44 rounded-lg" />
            <Skeleton className="ml-auto h-3 w-24" />
          </div>
          <div className="border-b border-line bg-mist/40 p-4">
            <Skeleton className="h-12 w-full max-w-md rounded-lg" />
          </div>
          <div className="grid gap-3 border-b border-line bg-mist/40 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-2.5">
                <Skeleton className="size-8 rounded-lg" />
                <div>
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="mt-1.5 h-4 w-20" />
                </div>
              </div>
            ))}
          </div>
          <ul className="divide-y divide-line">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.95fr)_auto] lg:items-center">
                <div className="flex items-start gap-3">
                  <Skeleton className="size-11 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="mt-2 h-3 w-56 max-w-full" />
                    <div className="mt-2 flex gap-1.5">
                      <Skeleton className="h-5 w-24 rounded-full" />
                      <Skeleton className="h-5 w-28 rounded-full" />
                    </div>
                    <Skeleton className="mt-2 h-7 w-44 rounded-full" />
                    <Skeleton className="mt-2 h-3 w-56 max-w-full" />
                  </div>
                </div>
                <div className="rounded-lg border border-line/70 bg-mist/70 p-3">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="mt-2 h-3 w-full" />
                  <Skeleton className="mt-3 h-5 w-28" />
                </div>
                <div className="flex flex-col gap-1.5 lg:w-40">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
