"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Trash2Icon, XIcon } from "lucide-react";
import { Suspense, useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import { AmountInput, Field } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { useCommit } from "@/components/shell/ledger-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { todayInIndia } from "@/lib/dates";
import { newId } from "@/lib/id";
import { formatMoney, parseAmount, toAmountInput } from "@/lib/money";
import type { Movement } from "@/lib/types";
import { expenseInput, paymentInput, type ActionResult } from "@/lib/validation";
import {
  createExpense,
  createPayment,
  deleteExpense,
  deletePayment,
  restoreExpense,
  restorePayment,
  updateExpense,
  updatePayment,
} from "@/server/actions/entries";
import { useComposer, type Draft, type Mode, type Request } from "./composer-context";
import { ModeSwitch } from "./mode-switch";
import { BillingPicker, CategoryPicker, ProjectPicker } from "./pickers";

/** How long the tick stays before the panel closes. */
const TICK = 260;

type Errors = Partial<Record<"amount" | "description" | "billingId" | "day" | "note", string>>;

function startingDraft(request: Request): Draft {
  if (request.draft) return request.draft;
  const blank = { description: "", projectId: null, category: "other", billingId: null, note: "" };
  const { editing } = request;
  if (editing?.kind === "expense") {
    const { expense } = editing;
    return {
      ...blank,
      id: expense.id,
      amount: toAmountInput(expense.amount),
      description: expense.description,
      projectId: expense.projectId,
      category: expense.category,
      day: expense.spentOn,
    };
  }
  if (editing?.kind === "payment") {
    const { payment } = editing;
    return {
      ...blank,
      id: payment.id,
      amount: toAmountInput(payment.amount),
      billingId: payment.billingId,
      note: payment.note,
      day: payment.receivedOn,
    };
  }
  return {
    ...blank,
    id: newId(),
    amount: "",
    projectId: request.projectId ?? null,
    billingId: request.billingId ?? null,
    day: todayInIndia(),
  };
}

/** Turns the form into something to save, or says which fields need attention. */
function read(mode: Mode, draft: Draft, editing: Movement | undefined): { errors: Errors } | { entry: Movement } {
  const errors: Errors = {};
  const amount = parseAmount(draft.amount);
  if (!amount.ok) errors.amount = amount.error;
  const paise = amount.ok ? amount.paise : 1;
  const at = editing?.at ?? new Date().toISOString();

  if (mode === "expense") {
    const addedBy = editing?.kind === "expense" ? editing.expense.addedBy : null;
    const parsed = expenseInput.safeParse({ ...draft, amount: paise, spentOn: draft.day });
    if (parsed.success && amount.ok) {
      return { entry: { kind: "expense", at, expense: { ...parsed.data, addedBy } } };
    }
    for (const issue of parsed.error?.issues ?? []) {
      if (issue.path[0] === "description") errors.description = issue.message;
      if (issue.path[0] === "spentOn") errors.day = "Choose a date.";
    }
    return { errors };
  }

  const addedBy = editing?.kind === "payment" ? editing.payment.addedBy : null;
  const parsed = paymentInput.safeParse({ ...draft, amount: paise, receivedOn: draft.day });
  if (parsed.success && amount.ok) {
    return { entry: { kind: "payment", at, payment: { ...parsed.data, addedBy } } };
  }
  for (const issue of parsed.error?.issues ?? []) {
    if (issue.path[0] === "billingId") errors.billingId = "Choose which project this payment is for.";
    if (issue.path[0] === "receivedOn") errors.day = "Choose a date.";
    if (issue.path[0] === "note") errors.note = issue.message;
  }
  return { errors };
}

function describe(entry: Movement) {
  return entry.kind === "expense"
    ? `“${entry.expense.description}” (${formatMoney(entry.expense.amount)})`
    : `the ${formatMoney(entry.payment.amount)} payment`;
}

function save(entry: Movement, isNew: boolean): Promise<ActionResult> {
  if (entry.kind === "expense") {
    const { id, projectId, amount, spentOn, description, category } = entry.expense;
    const input = { id, projectId, amount, spentOn, description, category };
    return isNew ? createExpense(input) : updateExpense(input);
  }
  const { id, billingId, amount, receivedOn, note } = entry.payment;
  const input = { id, billingId, amount, receivedOn, note };
  return isNew ? createPayment(input) : updatePayment(input);
}

export function EntryForm({ request, amountRef }: { request: Request; amountRef: RefObject<HTMLInputElement | null> }) {
  const { editing } = request;
  const { open, close } = useComposer();
  const commit = useCommit();
  const form = useRef<HTMLFormElement>(null);
  /** Ids already sent, so a double click can't send one twice. */
  const sent = useRef(new Set<string>());

  const [mode, setMode] = useState(request.mode);
  const [draft, setDraft] = useState(() => startingDraft(request));
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<"save" | "another" | null>(null);

  const set = <Key extends keyof Draft>(key: Key, value: Draft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    // The tick has been seen once the next one is being typed, and the button is needed again.
    setDone((current) => (current === "another" ? null : current));
  };

  function submit(addAnother: boolean) {
    if (sent.current.has(draft.id)) return;
    const result = read(mode, draft, editing);
    if ("errors" in result) {
      setErrors(result.errors);
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    sent.current.add(draft.id);
    const { entry } = result;
    commit({
      change: { before: editing ?? null, after: entry },
      action: () => save(entry, !editing),
      failure: `Couldn’t save ${describe(entry)}.`,
      onEdit: () => open({ ...request, mode, draft, entrance: "fade" }),
    });

    setDone(addAnother ? "another" : "save");
    if (addAnother) {
      setDraft({ ...draft, id: newId(), amount: "", description: "", note: "" });
      setErrors({});
      amountRef.current?.focus();
      setTimeout(() => setDone(null), 900);
    } else {
      setTimeout(close, TICK);
    }
  }

  function remove() {
    if (!editing || sent.current.has(draft.id)) return;
    sent.current.add(draft.id);
    const isExpense = editing.kind === "expense";
    const id = draft.id;
    commit({
      change: { before: editing, after: null },
      action: () => (isExpense ? deleteExpense({ id }) : deletePayment({ id })),
      failure: `Couldn’t delete ${describe(editing)}.`,
    });
    toast(isExpense ? "Expense deleted" : "Payment deleted", {
      duration: 10_000,
      action: {
        label: "Undo",
        onClick: () =>
          commit({
            change: { before: null, after: editing },
            action: () => (isExpense ? restoreExpense({ id }) : restorePayment({ id })),
            failure: `Couldn’t bring back ${describe(editing)}.`,
          }),
      },
    });
    close();
  }

  const title = editing
    ? mode === "expense" ? "Edit expense" : "Edit payment"
    : mode === "expense" ? "Add expense" : "Record payment";
  const addedBy = editing?.kind === "expense" ? editing.expense.addedBy : editing?.payment.addedBy;

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
      className="p-5 max-md:p-4 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center gap-2">
        <Dialog.Title className={editing ? "flex-1 text-base font-medium" : "sr-only"}>{title}</Dialog.Title>
        {!editing && <ModeSwitch value={mode} onChange={(next) => { setMode(next); setErrors({}); }} />}
        <Dialog.Close render={<Button variant="ghost" size="icon" className="-mr-2" aria-label="Close" />}>
          <XIcon />
        </Dialog.Close>
      </div>

      <div className="mt-5 space-y-4">
        <Field label="Amount" error={errors.amount} className="border-b pb-3">
          {(control) => (
            <AmountInput
              {...control}
              ref={amountRef}
              size="large"
              name="amount"
              value={draft.amount}
              onValueChange={(value) => set("amount", value)}
            />
          )}
        </Field>

        {mode === "expense" ? (
          <>
            <Field label="What was it for?" error={errors.description}>
              {(control) => (
                <Input
                  {...control}
                  name="description"
                  autoComplete="off"
                  enterKeyHint="done"
                  maxLength={200}
                  value={draft.description}
                  onChange={(event) => set("description", event.target.value)}
                />
              )}
            </Field>
            <Field label="Project">
              {(control) => (
                <Suspense fallback={<Skeleton className="h-10 rounded-control max-md:h-11" />}>
                  <ProjectPicker {...control} value={draft.projectId} onChange={(id) => set("projectId", id)} />
                </Suspense>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                {(control) => (
                  <CategoryPicker {...control} value={draft.category} onChange={(value) => set("category", value)} />
                )}
              </Field>
              <DateField error={errors.day} value={draft.day} onChange={(day) => set("day", day)} />
            </div>
          </>
        ) : (
          <>
            <Field label="For" error={errors.billingId}>
              {(control) => (
                <Suspense fallback={<Skeleton className="h-10 rounded-control max-md:h-11" />}>
                  <BillingPicker {...control} value={draft.billingId} onChange={(id) => set("billingId", id)} />
                </Suspense>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <DateField error={errors.day} value={draft.day} onChange={(day) => set("day", day)} />
              <Field label="Note (optional)" error={errors.note}>
                {(control) => (
                  <Input
                    {...control}
                    name="note"
                    autoComplete="off"
                    maxLength={200}
                    value={draft.note}
                    onChange={(event) => set("note", event.target.value)}
                  />
                )}
              </Field>
            </div>
          </>
        )}
      </div>

      <div className="mt-6 flex items-center gap-2">
        <SubmitButton state={done === "save" ? "done" : "idle"} className="flex-1">
          {editing ? "Save" : title}
        </SubmitButton>
        {editing ? (
          <Button variant="destructive" onClick={remove}>
            <Trash2Icon />
            Delete
          </Button>
        ) : (
          <SubmitButton
            type="button"
            variant="outline"
            state={done === "another" ? "done" : "idle"}
            onClick={() => submit(true)}
            className="px-3"
          >
            <span className="max-[22rem]:hidden">Save and </span>add another
          </SubmitButton>
        )}
      </div>
      {addedBy && <p className="mt-4 truncate text-xs text-muted-foreground">Added by {addedBy}</p>}
    </form>
  );
}

function DateField({ error, value, onChange }: { error?: string; value: string; onChange: (day: string) => void }) {
  return (
    <Field label="Date" error={error}>
      {(control) => (
        <Input
          {...control}
          type="date"
          name="date"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="figures appearance-none"
        />
      )}
    </Field>
  );
}
