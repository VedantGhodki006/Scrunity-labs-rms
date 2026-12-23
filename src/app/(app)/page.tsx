import type { Metadata } from "next";
import { Suspense } from "react";
import { Overview } from "@/components/overview/overview";
import { Activity } from "@/components/projects/activity";
import { ProjectRowsSkeleton } from "@/components/projects/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview activity={<Activity params={searchParams} />} />
    </Suspense>
  );
}

function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="mt-1 h-[calc(clamp(2.25rem,10.5vw,5.5rem)*1.1)] w-3/5" />
      <Skeleton className="mt-3 h-5 w-72 max-w-full" />
      <div className="-mx-3 mt-14 border-b px-3 pb-3 max-md:mt-10">
        <Skeleton className="h-6 w-32" />
      </div>
      <ProjectRowsSkeleton />
    </div>
  );
}
