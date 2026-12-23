"use client";

import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";
import { formatMoney } from "@/lib/money";
import { othersIn, ownAmount, type Group } from "@/lib/ledger";
import { fromKeyboard, MORPH } from "@/lib/motion";
import type { Project } from "@/lib/types";
import { COLUMNS, Figure, OverBy, SpendBar } from "./figures";
import type { ProjectPanelState } from "./use-project-panel";

/** Two pages can hold the same project at once, so the page's name is part of every id. */
export const projectLayoutId = (scope: string, projectId: string, part = "surface") =>
  `${scope}-project-${projectId}-${part}`;

export function ProjectRow({
  scope,
  group,
  project,
  panel,
  grouping,
  showClient,
}: {
  scope: string;
  group: Group;
  project: Project;
  panel: ProjectPanelState;
  /** Rows slide to a new place only when this changes. */
  grouping: string;
  showClient: boolean;
}) {
  const reduced = useReducedMotion();
  const amount = ownAmount(group, project);
  const profit = amount === null ? null : amount - project.spent;
  const isOpen = panel.projectId === project.id;
  const shared = {
    layoutDependency: `${isOpen}|${grouping}`,
    transition: MORPH,
  };
  const layoutId = (part?: string) => (reduced ? undefined : projectLayoutId(scope, project.id, part));

  const about = [
    showClient && group.client.name,
    group.clubbed &&
      `Clubbed with ${othersIn(group, project)}${group.billing.amount === null ? "" : ` · ${formatMoney(group.billing.amount)}`}`,
    project.status === "done" && "Done",
    project.archived && "Archived",
  ].filter(Boolean);

  return (
    <motion.button
      type="button"
      data-project-row={`${scope}-${project.id}`}
      layoutId={layoutId()}
      {...shared}
      animate={{ borderRadius: "0px" }}
      aria-haspopup="dialog"
      onClick={(event) => panel.open(project.id, fromKeyboard(event) ? "instant" : "morph")}
      className="block w-full cursor-default bg-background text-left transition-[background-color] duration-150 ease-out hover:bg-muted"
    >
      <motion.span layout="position" {...shared} className={cn(COLUMNS, "px-3 py-4")}>
        <motion.span layoutId={layoutId("name")} layout="position" {...shared} className="min-w-0 truncate text-base font-medium" title={project.name}>
          {project.name}
        </motion.span>
        <motion.span
          layoutId={layoutId("amount")}
          layout="position"
          {...shared}
          className={cn("figures text-right text-sm whitespace-nowrap", amount === null && "text-muted-foreground")}
        >
          <span className="sr-only">Amount </span>
          {amount !== null ? formatMoney(amount) : group.clubbed ? "Shared" : "Not agreed"}
        </motion.span>
        <Figure label="Spent" value={project.spent} />
        <Figure label="Profit" value={profit} bad={profit !== null && profit < 0} className="max-md:justify-end" />
        {(about.length > 0 || (amount !== null && project.spent > amount)) && (
          <span className="col-span-full flex min-w-0 flex-wrap gap-x-3 text-xs text-muted-foreground">
            {about.length > 0 && <span className="min-w-0 truncate">{about.join(" · ")}</span>}
            <OverBy amount={amount} spent={project.spent} />
          </span>
        )}
        {amount !== null && <SpendBar amount={amount} spent={project.spent} className="col-span-full mt-1" />}
      </motion.span>
    </motion.button>
  );
}
