"use client";

import NumberFlow from "@number-flow/react";
import { PencilIcon } from "lucide-react";
import { useState } from "react";
import { AmountInput, Field, FormError } from "@/components/common/field";
import { SubmitButton } from "@/components/common/submit-button";
import { useSubmit } from "@/components/common/use-submit";
import { useVisible } from "@/components/common/use-visible";
import { useLedger } from "@/components/shell/ledger-provider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { formatMoney, parseAmount, toAmountInput } from "@/lib/money";
import type { Totals } from "@/lib/types";
import { setOpeningBalance } from "@/server/actions/projects";

const EASING = "cubic-bezier(0.23, 1, 0.32, 1)";

function Rolling({ paise }: { paise: number }) {
  const hasPaise = paise % 100 !== 0;
  return (
    <NumberFlow
      value={paise / 100}
      locales="en-IN"
      format={{
        style: "currency",
        currency: "INR",
        minimumFractionDigits: hasPaise ? 2 : 0,
        maximumFractionDigits: hasPaise ? 2 : 0,
      }}
      transformTiming={{ duration: 700, easing: EASING }}
      opacityTiming={{ duration: 300, easing: EASING }}
    />
  );
}

export function Balance() {
  const { totals } = useLedger();
  const { opening, received, spent, toCollect } = totals;
  return (
    <section aria-labelledby="balance">
      <h1 id="balance" className="mono-caption text-muted-foreground">
        Balance
      </h1>
      <div className="mt-1 flex items-center gap-1">
        <p className="figures min-w-0 text-[clamp(2.25rem,10.5vw,5.5rem)] leading-[1.1] font-medium tracking-[-0.03em] whitespace-nowrap">
          <Rolling paise={opening + received - spent} />
        </p>
        <OpeningBalance totals={totals} />
      </div>
      <dl className="figures mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <Total label="Received" value={received} />
        <Total label="Spent" value={spent} />
        <Total label="To collect" value={toCollect} />
      </dl>
    </section>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{formatMoney(value)}</dd>
    </div>
  );
}

function OpeningBalance({ totals }: { totals: Totals }) {
  const [open, setOpen] = useState(false);
  const visible = useVisible();
  return (
    <Popover open={open && visible} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            // The rolling digits have a soft edge that reaches past the figure. Keep this above it.
            className="relative z-10 text-muted-foreground"
            aria-label="Edit opening balance"
          />
        }
      >
        <PencilIcon />
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverTitle className="mb-4 text-base font-medium">Opening balance</PopoverTitle>
        <OpeningForm opening={totals.opening} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function OpeningForm({ opening, onDone }: { opening: number; onDone: () => void }) {
  const [amount, setAmount] = useState(toAmountInput(opening));
  const [invalid, setInvalid] = useState<string>();
  const { pending, error, submit } = useSubmit();
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = parseAmount(amount || "0", { allowZero: true, allowNegative: true });
        setInvalid(parsed.ok ? undefined : parsed.error);
        if (parsed.ok) submit(() => setOpeningBalance({ amount: parsed.paise }), onDone);
      }}
    >
      <Field label="Amount" error={invalid} hint="What was in the bank before you started tracking here.">
        {(control) => <AmountInput {...control} value={amount} onValueChange={setAmount} />}
      </Field>
      <FormError>{error}</FormError>
      <SubmitButton state={pending ? "busy" : "idle"} className="w-full">
        Save
      </SubmitButton>
    </form>
  );
}
