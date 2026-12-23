"use client";

import { PlusIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { fromKeyboard, MORPH } from "@/lib/motion";
import { ADD_BUTTON, composerLayoutId, useComposer } from "./composer-context";

export function AddButton() {
  const { request, open } = useComposer();
  const reduced = useReducedMotion();
  const isOrigin = request?.source === ADD_BUTTON;

  return (
    <motion.button
      type="button"
      data-composer-source={ADD_BUTTON}
      layoutId={reduced ? undefined : composerLayoutId(ADD_BUTTON)}
      layoutDependency={isOrigin}
      animate={{ borderRadius: "0px" }}
      transition={MORPH}
      aria-haspopup="dialog"
      aria-expanded={request !== null}
      aria-keyshortcuts="N"
      onClick={(event) =>
        open({ mode: "expense", entrance: fromKeyboard(event) ? "instant" : "morph", source: ADD_BUTTON })
      }
      className={cn(
        buttonVariants({ size: "lg" }),
        "fixed right-6 bottom-6 z-30 transition-[background-color] max-md:right-2 max-md:bottom-[calc(0.5rem+env(safe-area-inset-bottom))] max-md:h-12",
      )}
    >
      <motion.span layout="position" layoutDependency={isOrigin} transition={MORPH} className="inline-flex items-center gap-2">
        <PlusIcon />
        Add
        <kbd aria-hidden className="mono-caption ml-1 opacity-70 max-md:hidden">
          N
        </kbd>
      </motion.span>
    </motion.button>
  );
}
