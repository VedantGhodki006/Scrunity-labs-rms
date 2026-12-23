"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { AmountInput, Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { useSubmit } from "@/components/common/use-submit";
import { useLedger } from "@/components/shell/ledger-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { newId } from "@/lib/id";
import { groupName, groupsOf, type Group } from "@/lib/ledger";
import { formatMoney, parseAmount, splitEqually, toAmountInput } from "@/lib/money";
import type { Project } from "@/lib/types";
import { clubProjects, separateProject, splitAmount, updateProject } from "@/server/actions/projects";

/** An empty field means "not agreed yet". */
export function readAgreed(text: string): { paise: number | null; error?: string } {
  if (!text.trim()) return { paise: null };
  const parsed = parseAmount(text, { allowZero: true });
  return parsed.ok ? { paise: parsed.paise } : { paise: null, error: parsed.error };
}

/** Sums the amounts that are agreed. Null when none are. */
export function sumAgreed(amounts: (number | null)[]): number | null {
  const agreed = amounts.filter((a) => a !== null);
  return agreed.length ? agreed.reduce((sum, a) => sum + a, 0) : null;
}

function PanelForm({
  title,
  about,
  save,
  pending,
  error,
  onBack,
  onSubmit,
  children,
}: {
  title: string;
  about?: ReactNode;
  save: string;
  pending: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <form
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit();
      }}
      className="mt-5 space-y-5 border-t pt-5"
    >
      <div className="space-y-1">
        <h3 className="text-base font-medium">{title}</h3>
        {about && <p className="text-sm text-pretty text-muted-foreground">{about}</p>}
      </div>
      {children}
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        <SubmitButton state={pending ? "busy" : "idle"} className="flex-1">
          {save}
        </SubmitButton>
        <Button variant="outline" onClick={onBack}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function EditForm({ group, project, onBack }: { group: Group; project: Project; onBack: () => void }) {
  const { pending, error, submit } = useSubmit();
  const [name, setName] = useState(project.name);
  const [amount, setAmount] = useState(toAmountInput(group.billing.amount));
  const [errors, setErrors] = useState<{ name?: string; amount?: string }>({});
  return (
    <PanelForm
      title="Edit project"
      save="Save"
      pending={pending}
      error={error}
      onBack={onBack}
      onSubmit={() => {
        const agreed = readAgreed(amount);
        const found = { name: name.trim() ? undefined : "Enter a project name.", amount: agreed.error };
        setErrors(found);
        if (found.name || found.amount) return;
        submit(() => updateProject({ id: project.id, name, amount: agreed.paise }), onBack);
      }}
    >
      <Field label="Project name" error={errors.name}>
        {(control) => (
          <Input {...control} autoFocus autoComplete="off" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <Field
        label={group.clubbed ? "Amount for the group" : "Amount"}
        error={errors.amount}
        hint={group.split ? "Changing this removes the split." : "Leave empty if it isn’t agreed yet."}
      >
        {(control) => <AmountInput {...control} value={amount} onValueChange={setAmount} />}
      </Field>
    </PanelForm>
  );
}

/** Other billings of the same client, as things to club with. */
export function BillingChoices({
  groups,
  selected,
  onChange,
}: {
  groups: Group[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const id = useId();
  return (
    <ul className="divide-y border-y">
      {groups.map((group) => {
        const billingId = group.billing.id;
        const checked = selected.includes(billingId);
        return (
          <li key={billingId}>
            <label
              htmlFor={`${id}-${billingId}`}
              className="flex min-h-11 cursor-default items-center gap-3 px-3 py-2 text-sm hover:bg-muted"
            >
              <Checkbox
                id={`${id}-${billingId}`}
                checked={checked}
                onCheckedChange={(on) => onChange(on ? [...selected, billingId] : selected.filter((s) => s !== billingId))}
              />
              <span className="min-w-0 flex-1 truncate">{groupName(group)}</span>
              <span className="figures text-muted-foreground">
                {group.billing.amount === null ? "Not agreed" : formatMoney(group.billing.amount)}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

export function ClubForm({
  group,
  project,
  onBack,
  onDone,
}: {
  group: Group;
  project: Project;
  onBack: () => void;
  onDone: () => void;
}) {
  const others = groupsOf(useLedger()).filter(
    (g) =>
      g.client.id === group.client.id && g.billing.id !== group.billing.id && g.projects.some((p) => !p.archived),
  );
  const { pending, error, setError, submit } = useSubmit();
  const [selected, setSelected] = useState<string[]>(others.length === 1 ? [others[0].billing.id] : []);
  /** Null follows the sum until someone types their own total. */
  const [typed, setTyped] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string>();

  const chosen = others.filter((g) => selected.includes(g.billing.id));
  const sum = sumAgreed([group, ...chosen].map((g) => g.billing.amount));
  const amount = typed ?? toAmountInput(sum);

  return (
    <PanelForm
      title={`Club ${project.name} with`}
      about="They’ll share one amount. Payments already received move across."
      save="Club projects"
      pending={pending}
      error={error}
      onBack={onBack}
      onSubmit={() => {
        const agreed = readAgreed(amount);
        setAmountError(agreed.error);
        if (!chosen.length) return setError("Choose at least one other project.");
        if (agreed.error) return;
        submit(
          () => clubProjects({ projectIds: [project.id, ...chosen.map((g) => g.projects[0].id)], amount: agreed.paise }),
          onDone,
        );
      }}
    >
      <BillingChoices groups={others} selected={selected} onChange={setSelected} />
      <Field label="Amount for the group" error={amountError} hint="Starts as the sum of the separate amounts.">
        {(control) => <AmountInput {...control} value={amount} onValueChange={setTyped} />}
      </Field>
    </PanelForm>
  );
}

export function SeparateForm({
  group,
  project,
  onBack,
  onDone,
}: {
  group: Group;
  project: Project;
  onBack: () => void;
  onDone: () => void;
}) {
  const { pending, error, submit } = useSubmit();
  const { amount: total } = group.billing;
  const share = project.splitAmount;
  const [billingId] = useState(newId);
  const [own, setOwn] = useState(toAmountInput(share));
  const [rest, setRest] = useState(toAmountInput(share !== null && total !== null ? total - share : null));
  const [errors, setErrors] = useState<{ own?: string; rest?: string }>({});
  const others = group.projects.filter((p) => p.id !== project.id).map((p) => p.name).join(" + ");
  return (
    <PanelForm
      title={`Separate ${project.name}`}
      about={`The ${formatMoney(group.billing.received)} already received stays with ${others}. Leave an amount empty if it isn’t agreed yet.`}
      save="Separate project"
      pending={pending}
      error={error}
      onBack={onBack}
      onSubmit={() => {
        const mine = readAgreed(own);
        const theirs = readAgreed(rest);
        setErrors({ own: mine.error, rest: theirs.error });
        if (mine.error || theirs.error) return;
        submit(
          () =>
            separateProject({
              projectId: project.id,
              newBillingId: billingId,
              projectAmount: mine.paise,
              groupAmount: theirs.paise,
            }),
          onDone,
        );
      }}
    >
      <Field label={`New amount for ${project.name}`} error={errors.own}>
        {(control) => <AmountInput {...control} autoFocus value={own} onValueChange={setOwn} />}
      </Field>
      <Field label={`New amount for ${others}`} error={errors.rest}>
        {(control) => <AmountInput {...control} value={rest} onValueChange={setRest} />}
      </Field>
    </PanelForm>
  );
}

export function SplitForm({ group, onBack }: { group: Group; onBack: () => void }) {
  const { billing, projects, split } = group;
  const total = billing.amount;
  const { pending, error, setError, submit } = useSubmit();
  const [shares, setShares] = useState(() => {
    const equal = splitEqually(total ?? 0, projects.length);
    return projects.map((p, i) => toAmountInput(split ? p.splitAmount : equal[i]));
  });

  if (total === null) {
    return (
      <PanelForm
        title="Split amount"
        about="Agree an amount for the group first. You can set it under Edit."
        save="Back"
        pending={false}
        error={null}
        onBack={onBack}
        onSubmit={onBack}
      >
        {null}
      </PanelForm>
    );
  }

  const parsed = shares.map((share) => readAgreed(share || "0"));
  const left = total - parsed.reduce((sum, p) => sum + (p.paise ?? 0), 0);
  return (
    <PanelForm
      title="Split amount"
      about={`Give each project its share of ${formatMoney(total)}.`}
      save="Save split"
      pending={pending}
      error={error}
      onBack={onBack}
      onSubmit={() => {
        if (parsed.some((p) => p.error)) return setError("Fix the amounts marked above.");
        if (left !== 0) return setError(`The shares must add up to ${formatMoney(total)}.`);
        submit(
          () =>
            splitAmount({
              billingId: billing.id,
              shares: projects.map((p, i) => ({ projectId: p.id, amount: parsed[i].paise ?? 0 })),
            }),
          onBack,
        );
      }}
    >
      {projects.map((project, i) => (
        <Field key={project.id} label={project.archived ? `${project.name} (archived)` : project.name} error={parsed[i].error}>
          {(control) => (
            <AmountInput
              {...control}
              autoFocus={i === 0}
              value={shares[i]}
              onValueChange={(value) => {
                setError(null);
                // With two projects, the other share follows, so the total stays right.
                const mine = readAgreed(value || "0").paise;
                const other = projects.length === 2 && mine !== null && mine <= total ? toAmountInput(total - mine) : null;
                setShares(shares.map((share, j) => (j === i ? value : (other ?? share))));
              }}
            />
          )}
        </Field>
      ))}
      <p role="status" className="figures text-sm text-muted-foreground">
        {left === 0
          ? "Adds up."
          : left > 0
            ? `${formatMoney(left)} left to share out.`
            : `${formatMoney(-left)} too much.`}
      </p>
      {split && (
        <Button variant="ghost" size="sm" className="-ml-3" onClick={() => submit(() => splitAmount({ billingId: billing.id, shares: [] }), onBack)}>
          Remove split
        </Button>
      )}
    </PanelForm>
  );
}
