import { cn } from "cn";
import type { ReactNode } from "react";
import { formatMoney } from "@/lib/money";

/** Solid is spent, hatching is what remains. All red once spending passes the amount. */
export function SpendBar({ amount, spent, className }: { amount: number; spent: number; className?: string }) {
  const over = spent > amount;
  const share = over ? 1 : amount === 0 ? 0 : spent / amount;
  return (
    <span aria-hidden className={cn("flex h-1.5 overflow-hidden", over ? "bg-destructive" : "hatch", className)}>
      {!over && <span className="h-full w-full origin-left bg-primary" style={{ transform: `scaleX(${share})` }} />}
    </span>
  );
}

export function OverBy({ amount, spent }: { amount: number | null; spent: number }) {
  if (amount === null || spent <= amount) return null;
  return <span className="figures text-destructive">Over by {formatMoney(spent - amount)}</span>;
}

/** Labelled inline on phones. On wide screens the column heading carries the label. */
export function Figure({
  label,
  value,
  bad,
  className,
}: {
  label: string;
  value: number | null;
  bad?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("figures flex min-w-0 items-baseline gap-1.5 text-sm whitespace-nowrap md:justify-end", className)}>
      <span className="text-xs text-muted-foreground md:sr-only">{label}</span>
      <span className={cn(bad && "text-destructive", value === null && "text-muted-foreground")}>
        {value === null ? "—" : formatMoney(value)}
      </span>
    </span>
  );
}

export const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_7.5rem_7.5rem_7.5rem]";

export function ColumnHeadings({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className={cn(COLUMNS, "border-b px-3 pb-3")}>
      <div className="flex min-w-0 items-center gap-1">
        <h2 className="min-w-0 truncate text-base font-medium tracking-tight">{title}</h2>
        {action}
      </div>
      {["Amount", "Spent", "Profit"].map((label) => (
        <span key={label} aria-hidden className="text-right mono-caption text-muted-foreground max-md:hidden">
          {label}
        </span>
      ))}
    </div>
  );
}
