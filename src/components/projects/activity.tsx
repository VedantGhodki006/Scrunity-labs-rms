import { Suspense } from "react";
import { getProjectActivity } from "@/server/queries";
import { ActivityList, ActivitySkeleton } from "./activity-list";

type Params = Promise<Record<string, string | string[] | undefined>>;

/** Loaded on the server for whichever project the address names. */
export function Activity({ params }: { params: Params }) {
  return (
    <Suspense fallback={<ActivitySkeleton />}>
      <Loaded params={params} />
    </Suspense>
  );
}

async function Loaded({ params }: { params: Params }) {
  const activity = await getProjectActivity(await params);
  return activity ? <ActivityList {...activity} /> : <ActivitySkeleton />;
}
