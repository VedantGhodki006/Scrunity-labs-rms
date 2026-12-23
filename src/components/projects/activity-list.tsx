"use client";

import { MovementRow } from "@/components/common/movement-row";
import { useChanges, useLedger } from "@/components/shell/ledger-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { changeMovements, movementId } from "@/lib/ledger";
import type { Movement } from "@/lib/types";
import { createContext, use } from "react";

/** The project the panel is showing right now, which can be ahead of what the server has sent. */
export const OpenProjectContext = createContext<string | null>(null);

export function ActivitySkeleton() {
  return (
    <div role="status" aria-label="Loading activity" className="divide-y">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex min-h-14 items-center justify-between gap-4 px-3">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

export function ActivityList({ projectId, movements }: { projectId: string; movements: Movement[] }) {
  const openProject = use(OpenProjectContext);
  const { projects } = useLedger();
  const changes = useChanges();
  if (openProject !== projectId) return <ActivitySkeleton />;

  const billingId = projects.find((p) => p.id === projectId)?.billingId;
  const list = changeMovements(movements, changes).filter((m) =>
    m.kind === "expense" ? m.expense.projectId === projectId : m.payment.billingId === billingId,
  );
  if (!list.length) {
    return (
      <p className="px-3 py-4 text-sm text-muted-foreground">
        Nothing yet. Add an expense or record a payment and it shows up here.
      </p>
    );
  }
  return (
    <div className="divide-y">
      {list.map((movement) => (
        <MovementRow key={movementId(movement)} movement={movement} showProject={false} />
      ))}
    </div>
  );
}
