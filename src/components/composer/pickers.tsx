"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLedger } from "@/components/shell/ledger-provider";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/categories";
import { groupName, groupsOf } from "@/lib/ledger";

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

export const GENERAL = "general";

/** Active projects by client, plus whichever one is already chosen. Finished ones only when asked for. */
export function useProjectOptions(selected?: string | null, { done = false } = {}) {
  const ledger = useLedger();
  const clients = new Map(ledger.clients.map((c) => [c.id, c.name]));
  return ledger.projects
    .filter((p) => (!p.archived && (done || p.status === "active")) || p.id === selected)
    .map((p) => ({ value: p.id, label: p.name, client: clients.get(p.clientId) ?? "" }))
    .sort((a, b) => a.client.localeCompare(b.client) || a.label.localeCompare(b.label));
}

function OptionLabel({ label, client }: { label: string; client?: string }) {
  return (
    <>
      {label}
      {client && <span className="text-muted-foreground"> · {client}</span>}
    </>
  );
}

export function ProjectPicker({
  value,
  onChange,
  ...control
}: ControlProps & { value: string | null; onChange: (value: string | null) => void }) {
  const options = useProjectOptions(value);
  const selected = options.find((o) => o.value === value);
  return (
    <Select value={value ?? GENERAL} onValueChange={(next) => onChange(next === GENERAL ? null : next)}>
      <SelectTrigger {...control}>
        <SelectValue>{selected ? <OptionLabel {...selected} /> : "General"}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={GENERAL}>General</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <OptionLabel {...option} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function BillingPicker({
  value,
  onChange,
  ...control
}: ControlProps & { value: string | null; onChange: (value: string | null) => void }) {
  const options = groupsOf(useLedger())
    .filter((g) => g.projects.some((p) => !p.archived) || g.billing.id === value)
    .map((g) => ({ value: g.billing.id, label: groupName(g), client: g.client.name }))
    .sort((a, b) => a.client.localeCompare(b.client) || a.label.localeCompare(b.label));
  const selected = options.find((o) => o.value === value);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger {...control}>
        <SelectValue>
          {selected ? (
            <OptionLabel {...selected} />
          ) : (
            <span className="text-muted-foreground">
              {options.length ? "Choose a project" : "Add a project first"}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <OptionLabel {...option} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function CategoryPicker({
  value,
  onChange,
  ...control
}: ControlProps & { value: string; onChange: (value: string) => void }) {
  return (
    <Select value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger {...control}>
        <SelectValue>{CATEGORY_LABELS[value as keyof typeof CATEGORY_LABELS]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {CATEGORIES.map((category) => (
          <SelectItem key={category} value={category}>
            {CATEGORY_LABELS[category]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
