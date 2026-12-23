"use client";

import { useId, useRef, useState } from "react";
import { AmountInput, Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { useSubmit } from "@/components/common/use-submit";
import { useVisible } from "@/components/common/use-visible";
import { useLedger } from "@/components/shell/ledger-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { todayInIndia } from "@/lib/dates";
import { newId } from "@/lib/id";
import { groupsOf } from "@/lib/ledger";
import { parseAmount, toAmountInput } from "@/lib/money";
import { createProject } from "@/server/actions/projects";
import { ClientPicker, type ClientChoice } from "./client-picker";
import { BillingChoices, readAgreed, sumAgreed } from "./project-forms";

export function NewProjectButton() {
  const [open, setOpen] = useState(false);
  const visible = useVisible();
  return (
    <>
      <Button onClick={() => setOpen(true)}>New project</Button>
      <Dialog open={open && visible} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader title="New project" />
          <NewProjectForm onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

type Errors = Partial<Record<"client" | "name" | "amount" | "received" | "club", string>>;

function NewProjectForm({ onDone }: { onDone: () => void }) {
  const ledger = useLedger();
  const { pending, error, submit } = useSubmit();
  const form = useRef<HTMLFormElement>(null);
  const switchId = useId();
  const [ids] = useState(() => ({ project: newId(), billing: newId(), payment: newId(), client: newId() }));

  const [client, setClient] = useState<ClientChoice | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  /** The group's total. Null follows the sum until someone types their own. */
  const [groupAmount, setGroupAmount] = useState<string | null>(null);
  const [received, setReceived] = useState("");
  const [clubbing, setClubbing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});

  const existing = groupsOf(ledger).filter(
    (g) => g.client.id === client?.id && g.projects.some((p) => !p.archived),
  );
  const isClubbing = clubbing && existing.length > 0;
  const chosen = isClubbing ? existing.filter((g) => selected.includes(g.billing.id)) : [];
  const total =
    groupAmount ?? toAmountInput(sumAgreed([readAgreed(amount).paise, ...chosen.map((g) => g.billing.amount)]));

  function save() {
    const agreed = readAgreed(isClubbing ? total : amount);
    const paid = received.trim() ? parseAmount(received, { allowZero: true }) : { ok: true as const, paise: 0 };
    const found: Errors = {
      client: client ? undefined : "Choose a client, or type a new name and add it.",
      name: name.trim() ? undefined : "Enter a project name.",
      amount: agreed.error,
      received: paid.ok ? undefined : paid.error,
      club: isClubbing && !chosen.length ? "Choose at least one project, or turn this off." : undefined,
    };
    setErrors(found);
    if (!client || !paid.ok || Object.values(found).some(Boolean)) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    submit(
      () =>
        createProject({
          id: ids.project,
          billingId: ids.billing,
          paymentId: ids.payment,
          client,
          name,
          amount: agreed.paise,
          received: paid.paise,
          receivedOn: todayInIndia(),
          clubWith: chosen.map((g) => g.projects[0].id),
        }),
      onDone,
    );
  }

  return (
    <form
      ref={form}
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Field label="Client" error={errors.client}>
        {(control) => (
          <ClientPicker
            {...control}
            clients={ledger.clients.filter((c) => !c.archived)}
            newClientId={ids.client}
            value={client}
            onChange={(next) => {
              setClient(next);
              setSelected([]);
              setGroupAmount(null);
            }}
          />
        )}
      </Field>
      <Field label="Project name" error={errors.name}>
        {(control) => (
          <Input {...control} autoComplete="off" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>

      {existing.length > 0 && (
        <div className="space-y-3">
          <label htmlFor={switchId} className="flex min-h-11 items-center justify-between gap-4 text-sm">
            Club with other projects
            <Switch
              id={switchId}
              checked={clubbing}
              onCheckedChange={(on) => {
                setClubbing(on);
                setGroupAmount(null);
              }}
            />
          </label>
          {isClubbing && (
            <>
              <BillingChoices
                groups={existing}
                selected={selected}
                onChange={(next) => {
                  setSelected(next);
                  setGroupAmount(null);
                }}
              />
              <FormError>{errors.club}</FormError>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 max-[24rem]:grid-cols-1">
        {isClubbing ? (
          <Field label="Amount for the group" error={errors.amount} hint="Covers every project chosen.">
            {(control) => <AmountInput {...control} value={total} onValueChange={setGroupAmount} />}
          </Field>
        ) : (
          <Field label="Amount" error={errors.amount} hint="Leave empty if not agreed.">
            {(control) => <AmountInput {...control} value={amount} onValueChange={setAmount} />}
          </Field>
        )}
        <Field label="Received so far" error={errors.received}>
          {(control) => <AmountInput {...control} value={received} onValueChange={setReceived} />}
        </Field>
      </div>

      <FormError>{error}</FormError>
      <SubmitButton state={pending ? "busy" : "idle"} className="w-full">
        Add project
      </SubmitButton>
    </form>
  );
}
