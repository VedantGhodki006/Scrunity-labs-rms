"use client";

import { cn } from "cn";
import { useId, type ComponentProps, type ReactNode, type Ref } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatAmountInput } from "@/lib/money";

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/** A label, its control, and the error for it. */
export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: (control: ControlProps) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={cn("text-xs text-muted-foreground", error && "text-destructive")}>
          {note}
        </p>
      )}
    </div>
  );
}

export function FormError({ children }: { children: string | null | undefined }) {
  return (
    <div role="alert" className="text-sm text-destructive empty:hidden">
      {children}
    </div>
  );
}

/** Groups digits the Indian way as they are typed, without moving the caret. */
export function AmountInput({
  value,
  onValueChange,
  size = "default",
  className,
  ref,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "size"> & {
  value: string;
  onValueChange: (value: string) => void;
  size?: "default" | "large";
  ref?: Ref<HTMLInputElement>;
}) {
  const large = size === "large";
  return (
    <div className={cn("relative flex items-baseline", className)}>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none text-muted-foreground",
          large ? "mr-1 text-4xl tracking-[-0.03em]" : "absolute top-1/2 left-3 -translate-y-1/2 text-base md:text-sm",
        )}
      >
        ₹
      </span>
      <Input
        ref={ref}
        inputMode="decimal"
        autoComplete="off"
        autoCapitalize="none"
        enterKeyHint="done"
        placeholder="0"
        {...props}
        value={value}
        onChange={(event) => {
          const input = event.currentTarget;
          const caret = input.selectionStart ?? input.value.length;
          const before = input.value.slice(0, caret).replace(/,/g, "").length;
          const next = formatAmountInput(input.value);
          onValueChange(next);
          let position = 0;
          for (let seen = 0; position < next.length && seen < before; position++) {
            if (next[position] !== ",") seen++;
          }
          requestAnimationFrame(() => input.setSelectionRange(position, position));
        }}
        className={cn(
          "figures",
          large
            ? "h-14 rounded-none border-0 bg-transparent px-0 text-4xl tracking-[-0.03em] focus-visible:outline-none max-md:h-14 md:text-4xl"
            : "pl-7",
        )}
      />
    </div>
  );
}
