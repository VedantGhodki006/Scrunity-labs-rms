"use client";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import type { Group } from "@/lib/ledger";
import { FADE, FADE_OUT, MORPH } from "@/lib/motion";
import type { Project } from "@/lib/types";
import { Brackets } from "./brackets";
import { COLUMNS, Figure, OverBy, SpendBar } from "./figures";
import { ProjectRow } from "./project-row";
import type { ProjectPanelState } from "./use-project-panel";

/**
 * One block per billing. Clubbing keeps the first project's billing, so its block stays put,
 * the others slide into it, and the brackets draw in around them.
 */
export function ProjectGroups({
  scope,
  groups,
  shows,
  panel,
  grouping,
  showClient = false,
}: {
  scope: string;
  groups: Group[];
  shows: (project: Project) => boolean;
  panel: ProjectPanelState;
  grouping: string;
  showClient?: boolean;
}) {
  return (
    <ul className="divide-y">
      {groups.map((group) => {
        const { billing, clubbed, spent, profit } = group;
        return (
          <motion.li
            key={billing.id}
            layout="position"
            layoutDependency={grouping}
            transition={MORPH}
            className={cn("relative", clubbed && "my-4 border-y-0! py-3")}
          >
            <AnimatePresence initial={false}>{clubbed && <Brackets key="brackets" />}</AnimatePresence>
            <AnimatePresence initial={false}>
              {clubbed && (
                <motion.div
                  key="shared"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: FADE_OUT }}
                  transition={FADE}
                  className={cn(COLUMNS, "px-3 pt-1 pb-4")}
                >
                  <span className="mono-caption text-muted-foreground">
                    {group.split ? "Clubbed, split" : "Clubbed"}
                  </span>
                  <Figure label="Amount" value={billing.amount} className="justify-end font-medium" />
                  <Figure label="Spent" value={spent} />
                  <Figure label="Profit" value={profit} bad={profit !== null && profit < 0} className="max-md:justify-end" />
                  {billing.amount !== null && (
                    <>
                      <SpendBar amount={billing.amount} spent={spent} className="col-span-full mt-1" />
                      <span className="col-span-full text-xs empty:hidden">
                        <OverBy amount={billing.amount} spent={spent} />
                      </span>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div className={cn(clubbed && "divide-y border-t")}>
              {group.projects.filter(shows).map((project) => (
                <ProjectRow
                  key={project.id}
                  scope={scope}
                  group={group}
                  project={project}
                  panel={panel}
                  grouping={grouping}
                  showClient={showClient}
                />
              ))}
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}
