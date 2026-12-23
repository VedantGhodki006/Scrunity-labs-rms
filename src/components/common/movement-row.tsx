"use client";

import { useComposer } from "@/components/composer/composer-context";
import { useLedger } from "@/components/shell/ledger-provider";
import { CATEGORY_LABELS } from "@/lib/categories";
import { formatDay } from "@/lib/dates";
import { movementDay, movementId } from "@/lib/ledger";
import { formatSigned } from "@/lib/money";
import { fromKeyboard } from "@/lib/motion";
import type { Movement } from "@/lib/types";
import { cn } from "cn";

/** One line of money in or out. Opens for editing. */
export function MovementRow({
  movement,
  showDay = true,
  showProject = true,
}: {
  movement: Movement;
  showDay?: boolean;
  showProject?: boolean;
}) {
  const ledger = useLedger();
  const { open } = useComposer();
  const isPayment = movement.kind === "payment";
  const source = `entry-${movementId(movement)}`;

  let title: string;
  const about: string[] = [];
  if (movement.kind === "payment") {
    const { billingId, note } = movement.payment;
    const names = ledger.projects.filter((p) => p.billingId === billingId).map((p) => p.name);
    if (showProject) title = `Payment for ${names.join(" + ")}`;
    else title = names.length > 1 ? "Payment for the group" : "Payment received";
    if (note) about.push(note);
  } else {
    const { description, projectId, category } = movement.expense;
    title = description;
    if (showProject) about.push(ledger.projects.find((p) => p.id === projectId)?.name ?? "General");
    about.push(CATEGORY_LABELS[category]);
  }
  if (showDay) about.push(formatDay(movementDay(movement), ledger.today));

  return (
    <button
      type="button"
      data-composer-source={source}
      aria-haspopup="dialog"
      onClick={(event) =>
        open({
          mode: movement.kind,
          entrance: fromKeyboard(event) ? "instant" : "fade",
          source,
          editing: movement,
        })
      }
      className="flex min-h-14 w-full cursor-default items-center gap-4 px-3 py-2.5 text-left transition-[background-color] duration-150 ease-out hover:bg-muted"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm" title={title}>
          {title}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{about.join(" · ")}</span>
      </span>
      <span className={cn("figures shrink-0 text-sm", isPayment && "text-primary")}>
        {isPayment
          ? formatSigned(movement.payment.amount, "in")
          : formatSigned(movement.expense.amount, "out")}
      </span>
    </button>
  );
}
