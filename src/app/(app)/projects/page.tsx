import type { Metadata } from "next";
import { Suspense } from "react";
import { Activity } from "@/components/projects/activity";
import { ProjectsView } from "@/components/projects/projects-view";
import { ProjectRowsSkeleton } from "@/components/projects/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <Suspense fallback={<ProjectsSkeleton />}>
      <ProjectsView activity={<Activity params={searchParams} />} />
    </Suspense>
  );
}

function ProjectsSkeleton() {
  return (
    <div role="status" aria-label="Loading projects">
      <div className="flex min-h-11 items-center justify-between">
        <h1 className="text-2xl font-medium tracking-[-0.02em]">Projects</h1>
        <Skeleton className="h-10 w-28 max-md:h-11" />
      </div>
      <div className="-mx-3 mt-6 border-b px-3 pb-3">
        <Skeleton className="h-6 w-32" />
      </div>
      <ProjectRowsSkeleton />
    </div>
  );
}
