import { Skeleton } from "@/components/ui/skeleton";

/** The same height as a project row, so nothing moves when the real ones arrive. */
export function ProjectRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="-mx-3 divide-y">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="px-3 py-4">
          <div className="flex h-6 items-center justify-between gap-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3.5 w-24 md:w-80" />
          </div>
          <Skeleton className="mt-1.5 h-4 w-28" />
          <Skeleton className="mt-2.5 h-1.5 w-full" />
        </div>
      ))}
    </div>
  );
}
