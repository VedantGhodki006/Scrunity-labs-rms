"use client";

import { useState, type ReactNode } from "react";
import { Empty } from "@/components/common/empty";
import { useLedger } from "@/components/shell/ledger-provider";
import { Button } from "@/components/ui/button";
import { groupingKey, groupsOf } from "@/lib/ledger";
import type { Project } from "@/lib/types";
import { ClientMenu } from "./client-heading";
import { ColumnHeadings } from "./figures";
import { NewProjectButton } from "./new-project";
import { ProjectGroups } from "./project-groups";
import { ProjectPanel } from "./project-panel";
import { useProjectPanel } from "./use-project-panel";

const SCOPE = "projects";

export function ProjectsView({ activity }: { activity: ReactNode }) {
  const ledger = useLedger();
  const panel = useProjectPanel();
  const [showArchived, setShowArchived] = useState(false);

  const shows = (project: Project) => showArchived || !project.archived;
  const groups = groupsOf(ledger).filter((g) => g.projects.some(shows));
  const archived = ledger.projects.filter((p) => p.archived).length;
  const clients = ledger.clients.filter((c) => groups.some((g) => g.client.id === c.id));

  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h1 className="text-2xl font-medium tracking-[-0.02em]">Projects</h1>
        {clients.length > 0 && <NewProjectButton />}
      </div>

      <div className="-mx-3 mt-6 space-y-10">
        {clients.map((client) => (
          <section key={client.id} aria-label={client.name}>
            <ColumnHeadings title={client.name} action={!client.archived && <ClientMenu client={client} />} />
            <ProjectGroups
              scope={SCOPE}
              groups={groups.filter((g) => g.client.id === client.id)}
              shows={shows}
              panel={panel}
              grouping={groupingKey(ledger)}
            />
          </section>
        ))}
        {!clients.length && (
          <Empty action={<NewProjectButton />}>
            Add your first project to see what it earns. You can name the client as you go.
          </Empty>
        )}
      </div>

      {archived > 0 && (
        <Button variant="ghost" size="sm" className="-ml-3 mt-8" aria-pressed={showArchived} onClick={() => setShowArchived(!showArchived)}>
          {showArchived ? "Hide archived" : `Show archived (${archived})`}
        </Button>
      )}

      <ProjectPanel scope={SCOPE} panel={panel} activity={activity} />
    </>
  );
}
