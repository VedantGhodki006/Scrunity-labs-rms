"use client";

import { cn } from "cn";
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { SWAP } from "@/lib/motion";

/** The label gives way to a spinner or a tick. The button never changes size. */
export function SubmitButton({
  state = "idle",
  children,
  className,
  ...props
}: ComponentProps<typeof Button> & { state?: "idle" | "busy" | "done" }) {
  const Icon = state === "busy" ? LoaderCircleIcon : CheckIcon;
  return (
    <Button
      type="submit"
      aria-busy={state === "busy"}
      {...props}
      onClick={(event) => {
        if (state !== "idle") event.preventDefault();
        else props.onClick?.(event);
      }}
      className={cn("relative", className)}
    >
      <span
        className={cn(
          "inline-flex items-center gap-2 transition-opacity duration-150 ease-out",
          state !== "idle" && "opacity-0",
        )}
      >
        {children}
      </span>
      <AnimatePresence initial={false}>
        {state !== "idle" && (
          <motion.span
            key={state}
            aria-hidden
            className="absolute inset-0 grid place-items-center"
            initial={{ opacity: 0, scale: 0.25 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={SWAP}
          >
            <Icon className={cn(state === "busy" && "animate-spin [animation-duration:700ms]")} />
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}
