"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Empty } from "@/components/common/empty";
import { MovementRow } from "@/components/common/movement-row";
import { OpenComposerButton } from "@/components/composer/open-composer-button";
import { useChanges, useLedger } from "@/components/shell/ledger-provider";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDay } from "@/lib/dates";
import { changeExpensePage } from "@/lib/ledger";
import { formatMoney } from "@/lib/money";
import type { Expense, ExpensePage } from "@/lib/types";

export function ExpenseList({ page }: { page: ExpensePage }) {
  const { today } = useLedger();
  const params = useSearchParams();
  const { rows, total, count, next, older, filter } = changeExpensePage(page, useChanges());

  const link = (after: string | null) => {
    const query = new URLSearchParams(params);
    if (after) query.set("after", after);
    else query.delete("after");
    return `/expenses${query.size ? `?${query}` : ""}`;
  };

  const days: { day: string; expenses: Expense[] }[] = [];
  for (const expense of rows) {
    const last = days.at(-1);
    if (last?.day === expense.spentOn) last.expenses.push(expense);
    else days.push({ day: expense.spentOn, expenses: [expense] });
  }
  const filtered = filter.search !== "" || filter.project !== "all";

  return (
    <>
      <p className="figures flex min-h-11 items-center justify-between gap-4 text-sm" role="status">
        <span className="text-muted-foreground">
          {count === 1 ? "1 expense" : `${count.toLocaleString("en-IN")} expenses`}
        </span>
        <span className="text-base font-medium">{formatMoney(total)}</span>
      </p>

      {!rows.length &&
        (filtered ? (
          <Empty action={<Link href="/expenses" className={buttonVariants({ variant: "outline" })}>Show all expenses</Link>}>
            No expenses match. Try another word or a different project.
          </Empty>
        ) : (
          <Empty action={<OpenComposerButton mode="expense" />}>
            No expenses yet. Add the first one and it’s taken off the balance.
          </Empty>
        ))}

      <div className="-mx-3 space-y-8">
        {days.map(({ day, expenses }) => (
          <section key={day} aria-label={formatDay(day, today)}>
            <h2 className="border-b px-3 pb-2 text-sm font-medium">{formatDay(day, today)}</h2>
            <div className="divide-y">
              {expenses.map((expense) => (
                <MovementRow key={expense.id} movement={{ kind: "expense", at: "", expense }} showDay={false} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {(older || next) && (
        <nav aria-label="More expenses" className="mt-8 flex gap-2">
          {older && <Link href={link(null)} className={buttonVariants({ variant: "outline" })}>Back to newest</Link>}
          {next && <Link href={link(next)} className={buttonVariants({ variant: "outline" })}>Older expenses</Link>}
        </nav>
      )}
    </>
  );
}

export function ExpenseListSkeleton() {
  return (
    <div role="status" aria-label="Loading expenses">
      <div className="flex min-h-11 items-center justify-between">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="-mx-3 h-7 border-b px-3">
        <Skeleton className="h-4 w-14" />
      </div>
      <div className="-mx-3 divide-y">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex min-h-14 items-center justify-between gap-4 px-3">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-3.5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
