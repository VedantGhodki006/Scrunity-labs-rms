"use client";

import { createContext, startTransition, use, useOptimistic, type ReactNode } from "react";
import { toast } from "sonner";
import { changeLedger, type Change } from "@/lib/ledger";
import type { Ledger } from "@/lib/types";
import type { ActionResult } from "@/lib/validation";

export type Commit = {
  change: Change;
  action: () => Promise<ActionResult>;
  /** What failed, e.g. "Couldn't save “Hosting”." */
  failure: string;
  /** Reopens the form with what was typed. */
  onEdit?: () => void;
};

const LedgerContext = createContext<{
  ledger: Promise<Ledger>;
  changes: Change[];
  commit: (work: Commit) => void;
} | null>(null);

function useLedgerContext() {
  const value = use(LedgerContext);
  if (!value) throw new Error("This has to be rendered inside LedgerProvider.");
  return value;
}

/** Runs an action, turning a dropped connection into a normal result. */
export async function attempt(action: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await action();
  } catch (error) {
    // Next.js uses thrown signals for navigation. Those aren't failures.
    if (error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
    return { ok: false, error: "The server couldn't be reached. Check your connection and try again." };
  }
}

export function LedgerProvider({ ledger, children }: { ledger: Promise<Ledger>; children: ReactNode }) {
  const [changes, addChange] = useOptimistic<Change[], Change>([], (list, change) => [...list, change]);

  /** Shows the change at once. If saving fails it rolls back and offers Retry. */
  function commit(work: Commit) {
    startTransition(async () => {
      addChange(work.change);
      const result = await attempt(work.action);
      if (result.ok) return;
      toast.error(work.failure, {
        description: result.error,
        duration: Infinity,
        action: { label: "Retry", onClick: () => commit(work) },
        cancel: work.onEdit ? { label: "Edit", onClick: work.onEdit } : undefined,
      });
    });
  }

  return <LedgerContext value={{ ledger, changes, commit }}>{children}</LedgerContext>;
}

/** The latest figures, including changes that are still being saved. Suspends until loaded. */
export function useLedger(): Ledger {
  const { ledger, changes } = useLedgerContext();
  return changeLedger(use(ledger), changes);
}

export const useChanges = () => useLedgerContext().changes;
export const useCommit = () => useLedgerContext().commit;
