"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Empty } from "@/components/common/empty";
import { MovementRow } from "@/components/common/movement-row";
import { OpenComposerButton } from "@/components/composer/open-composer-button";
import { ColumnHeadings } from "@/components/projects/figures";
import { ProjectGroups } from "@/components/projects/project-groups";
import { ProjectPanel } from "@/components/projects/project-panel";
import { useProjectPanel } from "@/components/projects/use-project-panel";
import { useLedger } from "@/components/shell/ledger-provider";
import { buttonVariants } from "@/components/ui/button";
import { groupingKey, groupsOf, movementId } from "@/lib/ledger";
import type { Project } from "@/lib/types";
import { Balance } from "./balance";

const SCOPE = "overview";
const LATEST = 8;
const isActive = (project: Project) => project.status === "active" && !project.archived;

export function Overview({ activity }: { activity: ReactNode }) {
  const ledger = useLedger();
  const panel = useProjectPanel();
  const groups = groupsOf(ledger).filter((g) => g.projects.some(isActive));

  return (
    <>
      <Balance />

      <section className="-mx-3 mt-14 max-md:mt-10">
        <ColumnHeadings title="Active projects" />
        {groups.length ? (
          <ProjectGroups
            scope={SCOPE}
            groups={groups}
            shows={isActive}
            panel={panel}
            grouping={groupingKey(ledger)}
            showClient
          />
        ) : (
          <Empty
            action={
              <Link href="/projects" className={buttonVariants({ variant: "outline" })}>
                Go to projects
              </Link>
            }
          >
            No active projects. Add one with its agreed amount to see spend and profit here.
          </Empty>
        )}
      </section>

      <section className="-mx-3 mt-14 max-md:mt-10">
        <h2 className="border-b px-3 pb-3 text-base font-medium tracking-tight">Latest in and out</h2>
        {ledger.movements.length ? (
          <div className="divide-y">
            {ledger.movements.slice(0, LATEST).map((movement) => (
              <MovementRow key={movementId(movement)} movement={movement} />
            ))}
          </div>
        ) : (
          <Empty action={<OpenComposerButton mode="expense" />}>
            Nothing has moved yet. Add what you’ve spent, or record a payment once a project exists.
          </Empty>
        )}
      </section>

      <ProjectPanel scope={SCOPE} panel={panel} activity={activity} />
    </>
  );
}
