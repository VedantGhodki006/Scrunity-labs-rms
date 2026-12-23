"use client";

import { motion, useReducedMotion } from "motion/react";
import { FADE_OUT, MORPH } from "@/lib/motion";

const CORNERS = [
  "top-0 left-0",
  "top-0 right-0 rotate-90",
  "right-0 bottom-0 rotate-180",
  "bottom-0 left-0 -rotate-90",
];

/** The site's four corner marks. They mean one thing here: these projects share an amount. */
export function Brackets() {
  const reduced = useReducedMotion();
  // The drawn state is the same either way, so the server and the browser always agree on it.
  const hidden = { pathLength: reduced ? 1 : 0, opacity: 0 };
  return (
    <motion.span aria-hidden className="pointer-events-none absolute inset-0 text-foreground">
      {CORNERS.map((corner) => (
        <svg key={corner} viewBox="0 0 12 12" fill="none" className={`absolute size-3 ${corner}`}>
          <motion.path
            d="M0.5 12V0.5H12"
            stroke="currentColor"
            initial={hidden}
            animate={{ pathLength: 1, opacity: 1 }}
            exit={{ ...hidden, transition: reduced ? FADE_OUT : MORPH }}
            transition={MORPH}
          />
        </svg>
      ))}
    </motion.span>
  );
}
