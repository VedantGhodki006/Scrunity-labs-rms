"use client";

import { Dialog } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/common/field";
import { MorphContent, MorphDialog, type Entrance } from "@/components/common/morph-dialog";
import { useSubmit } from "@/components/common/use-submit";
import { composerLayoutId, useComposer, type Mode } from "@/components/composer/composer-context";
import { attempt, useLedger } from "@/components/shell/ledger-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { groupsOf, othersIn, ownAmount, type Group } from "@/lib/ledger";
import { formatMoney } from "@/lib/money";
import { fromKeyboard, MORPH } from "@/lib/motion";
import type { Project } from "@/lib/types";
import { archiveProject, restoreProject, setProjectStatus } from "@/server/actions/projects";
import { cn } from "cn";
import { OpenProjectContext } from "./activity-list";
import { OverBy, SpendBar } from "./figures";
import { ClubForm, EditForm, SeparateForm, SplitForm } from "./project-forms";
import { projectLayoutId } from "./project-row";
import type { ProjectPanelState } from "./use-project-panel";

type View = "details" | "edit" | "club" | "separate" | "split";

export function ProjectPanel({
  scope,
  panel,
  activity,
}: {
  scope: string;
  panel: ProjectPanelState;
  activity: ReactNode;
}) {
  const composer = useComposer();
  const groups = groupsOf(useLedger());
  const group = groups.find((g) => g.projects.some((p) => p.id === panel.projectId));
  const project = group?.projects.find((p) => p.id === panel.projectId);

  return (
    <MorphDialog
      open={project !== undefined}
      onClose={panel.close}
      shouldStayOpen={() => composer.request !== null}
      entrance={panel.entrance}
      layoutId={projectLayoutId(scope, panel.projectId ?? "")}
      radius="12px"
      returnTo={() => document.querySelector(`[data-project-row="${scope}-${panel.projectId}"]`)}
      className="inset-y-3 right-3 w-[min(32rem,calc(100vw-1.5rem))] max-md:inset-x-0 max-md:top-6 max-md:bottom-0 max-md:w-auto"
    >
      {group && project && (
        <OpenProjectContext value={project.id}>
          <Panel
            key={project.id}
            scope={scope}
            entrance={panel.entrance}
            group={group}
            project={project}
            canClub={groups.some(
              (g) => g.client.id === group.client.id && g !== group && g.projects.some((p) => !p.archived),
            )}
            activity={activity}
            onClose={panel.close}
          />
        </OpenProjectContext>
      )}
    </MorphDialog>
  );
}

function Panel({
  scope,
  entrance,
  group,
  project,
  canClub,
  activity,
  onClose,
}: {
  scope: string;
  entrance: Entrance;
  group: Group;
  project: Project;
  canClub: boolean;
  activity: ReactNode;
  onClose: () => void;
}) {
  const [view, setView] = useState<View>("details");
  const reduced = useReducedMotion();
  const morph = entrance === "morph" && !reduced;
  const layoutId = (part: string) => (morph ? projectLayoutId(scope, project.id, part) : undefined);

  const { billing, clubbed, split } = group;
  const own = ownAmount(group, project);
  const back = () => setView("details");

  return (
    <div data-project-panel className="flex h-full flex-col">
      <header className="flex items-start gap-3 px-5 pt-4 max-md:px-4">
        <div className="min-w-0 flex-1 pt-1.5">
          <Dialog.Title
            render={(props) => (
              <h2 {...props}>
                <motion.span
                  layoutId={layoutId("name")}
                  layout={morph ? "position" : false}
                  layoutDependency={project.id}
                  transition={MORPH}
                  className="block truncate text-base font-medium"
                  title={project.name}
                >
                  {project.name}
                </motion.span>
              </h2>
            )}
          />
          <MorphContent entrance={entrance} className="mt-0.5 truncate text-sm text-muted-foreground">
            {[group.client.name, project.status === "done" && "Done", project.archived && "Archived"]
              .filter(Boolean)
              .join(" · ")}
          </MorphContent>
        </div>
        <Dialog.Close render={<Button variant="ghost" size="icon" className="-mr-2" aria-label="Close" />}>
          <XIcon />
        </Dialog.Close>
      </header>

      <div className="px-5 pt-5 max-md:px-4">
        <MorphContent entrance={entrance} className="mono-caption mb-1 text-muted-foreground">
          {clubbed && split ? "Its share" : "Amount"}
        </MorphContent>
        <motion.p
          layoutId={layoutId("amount")}
          layout={morph ? "position" : false}
          layoutDependency={project.id}
          transition={MORPH}
          className={cn(
            "figures w-fit text-3xl leading-tight tracking-[-0.03em] whitespace-nowrap",
            own === null && "text-muted-foreground",
          )}
        >
          {own !== null ? formatMoney(own) : clubbed ? "Shared" : "Not agreed"}
        </motion.p>
      </div>

      <MorphContent
        entrance={entrance}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-6 max-md:px-4 max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        {clubbed && (
          <p className="text-sm text-pretty text-muted-foreground">
            Clubbed with {othersIn(group, project)}
            {billing.amount !== null && <span className="figures"> · {formatMoney(billing.amount)}</span>}
          </p>
        )}

        {view === "details" && (
          <Details
            group={group}
            project={project}
            canClub={canClub}
            split={split}
            activity={activity}
            onView={setView}
            onClose={onClose}
          />
        )}
        {view === "edit" && <EditForm group={group} project={project} onBack={back} />}
        {view === "club" && <ClubForm group={group} project={project} onBack={back} onDone={onClose} />}
        {view === "separate" && <SeparateForm group={group} project={project} onBack={back} onDone={onClose} />}
        {view === "split" && <SplitForm group={group} onBack={back} />}
      </MorphContent>
    </div>
  );
}

function Fact({ label, value, bad }: { label: string; value: number | null; bad?: boolean }) {
  return (
    <div className="min-w-0 py-3">
      <dt className="mono-caption text-muted-foreground">{label}</dt>
      <dd className={cn("figures mt-1 text-base", bad && "text-destructive", value === null && "text-muted-foreground")}>
        {value === null ? "—" : formatMoney(value)}
      </dd>
    </div>
  );
}

function Details({
  group,
  project,
  canClub,
  split,
  activity,
  onView,
  onClose,
}: {
  group: Group;
  project: Project;
  canClub: boolean;
  split: boolean;
  activity: ReactNode;
  onView: (view: View) => void;
  onClose: () => void;
}) {
  const { billing, clubbed } = group;
  const { pending, error, submit } = useSubmit();
  const own = ownAmount(group, project);
  const profit = own === null ? null : own - project.spent;
  const barAmount = own ?? billing.amount;
  const barSpent = own === null ? group.spent : project.spent;

  function archive() {
    submit(
      () => archiveProject({ id: project.id }),
      () => {
        onClose();
        toast(`${project.name} archived`, {
          duration: 10_000,
          action: {
            label: "Undo",
            onClick: async () => {
              const result = await attempt(() => restoreProject({ id: project.id }));
              if (!result.ok) toast.error(result.error);
            },
          },
        });
      },
    );
  }

  return (
    <>
      <dl className={cn("mt-3 grid grid-cols-2 gap-x-4 border-t", (!clubbed || split) && "min-[30rem]:grid-cols-3")}>
        {clubbed && !split ? (
          <>
            <Fact label="Group received" value={billing.received} />
            <Fact label="Spent on this" value={project.spent} />
            <Fact label="Group spent" value={group.spent} />
            <Fact label="Group profit" value={group.profit} bad={group.profit !== null && group.profit < 0} />
          </>
        ) : (
          <>
            <Fact label={clubbed ? "Group received" : "Received"} value={billing.received} />
            <Fact label="Spent" value={project.spent} />
            <Fact label="Profit" value={profit} bad={profit !== null && profit < 0} />
          </>
        )}
      </dl>
      {barAmount !== null && (
        <div className="space-y-2 text-sm">
          <SpendBar amount={barAmount} spent={barSpent} />
          <OverBy amount={barAmount} spent={barSpent} />
        </div>
      )}

      {project.archived ? (
        <Button className="mt-5" disabled={pending} onClick={() => submit(() => restoreProject({ id: project.id }))}>
          Bring back
        </Button>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <ComposerButton mode="expense" project={project} />
            <ComposerButton mode="payment" project={project} />
          </div>
          <div className="mt-2 -ml-3 flex flex-wrap">
            <Button variant="ghost" size="sm" onClick={() => onView("edit")}>Edit</Button>
            {canClub && <Button variant="ghost" size="sm" onClick={() => onView("club")}>Club</Button>}
            {clubbed && (
              <>
                <Button variant="ghost" size="sm" onClick={() => onView("separate")}>Separate</Button>
                <Button variant="ghost" size="sm" onClick={() => onView("split")}>Split amount</Button>
              </>
            )}
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                submit(() => setProjectStatus({ id: project.id, status: project.status === "done" ? "active" : "done" }))
              }
            >
              {project.status === "done" ? "Mark active" : "Mark done"}
            </Button>
            <Button variant="ghost" size="sm" disabled={pending} onClick={archive}>Archive</Button>
          </div>
        </>
      )}
      <FormError>{error}</FormError>

      <h3 className="mt-6 border-b pb-3 text-sm font-medium">Activity</h3>
      <div className="-mx-3">{activity}</div>
    </>
  );
}

/** The composer grows out of this button too, with the project already filled in. */
function ComposerButton({ mode, project }: { mode: Mode; project: Project }) {
  const { request, open } = useComposer();
  const reduced = useReducedMotion();
  const source = `panel-${mode}`;
  const isOrigin = request?.source === source;
  return (
    <motion.button
      type="button"
      data-composer-source={source}
      layoutId={reduced ? undefined : composerLayoutId(source)}
      layoutDependency={isOrigin}
      animate={{ borderRadius: "0px" }}
      transition={MORPH}
      aria-haspopup="dialog"
      onClick={(event) =>
        open({
          mode,
          entrance: fromKeyboard(event) ? "instant" : "morph",
          source,
          projectId: project.id,
          billingId: project.billingId,
        })
      }
      className={cn(
        buttonVariants({ variant: mode === "expense" ? "default" : "outline" }),
        "px-2 transition-[background-color]",
      )}
    >
      <motion.span layout="position" layoutDependency={isOrigin} transition={MORPH}>
        {mode === "expense" ? "Add expense" : "Record payment"}
      </motion.span>
    </motion.button>
  );
}
