"use client";

import { cn } from "cn";
import { motion } from "motion/react";
import { useId, useRef } from "react";
import { SWAP } from "@/lib/motion";
import type { Mode } from "./composer-context";

const MODES: { value: Mode; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "payment", label: "Payment" },
];

export function ModeSwitch({ value, onChange }: { value: Mode; onChange: (mode: Mode) => void }) {
  const marker = useId();
  const buttons = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({});
  return (
    <div role="radiogroup" aria-label="What to add" className="grid flex-1 grid-cols-2 rounded-control bg-muted p-1">
      {MODES.map((mode) => {
        const selected = mode.value === value;
        return (
          <button
            key={mode.value}
            ref={(node) => {
              buttons.current[mode.value] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(mode.value)}
            onKeyDown={(event) => {
              if (!/^Arrow/.test(event.key)) return;
              event.preventDefault();
              const other = mode.value === "expense" ? "payment" : "expense";
              onChange(other);
              buttons.current[other]?.focus();
            }}
            className={cn(
              "relative h-8 cursor-default mono-label transition-[color] duration-150 ease-out max-md:h-11",
              selected ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {selected && (
              <motion.span
                layoutId={marker}
                layoutDependency={value}
                className="absolute inset-0 bg-background shadow-[0_0_0_1px_var(--border)]"
                style={{ borderRadius: 4 }}
                transition={SWAP}
              />
            )}
            <span className="relative">{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}
