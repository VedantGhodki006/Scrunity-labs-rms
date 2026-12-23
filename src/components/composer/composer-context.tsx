"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { Entrance } from "@/components/common/morph-dialog";
import type { Movement } from "@/lib/types";

export type Mode = "expense" | "payment";

/** What was typed, kept so a failed save can be picked up again. */
export type Draft = {
  id: string;
  amount: string;
  description: string;
  projectId: string | null;
  category: string;
  billingId: string | null;
  note: string;
  day: string;
};

export type Request = {
  mode: Mode;
  entrance: Entrance;
  /** The button it grows out of, and returns to. */
  source: string;
  projectId?: string | null;
  billingId?: string | null;
  /** Set when changing something already saved. */
  editing?: Movement;
  draft?: Draft;
};

type ComposerContextValue = {
  /** Null when closed. */
  request: Request | null;
  open: (request: Request) => void;
  close: () => void;
};

const ComposerContext = createContext<ComposerContextValue | null>(null);

export function useComposer() {
  const value = use(ComposerContext);
  if (!value) throw new Error("This has to be rendered inside ComposerProvider.");
  return value;
}

export const ADD_BUTTON = "add";
export const composerLayoutId = (source: string) => `composer-${source}`;

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));

export function ComposerProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "n" || event.repeat || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      // Another form or menu is open. The project panel is the one thing N works on top of.
      const blocked = document.querySelector(
        "[role=dialog][data-open]:not([data-project-panel]), [role=menu], [role=listbox]",
      );
      if (blocked) return;
      event.preventDefault();
      setRequest({ mode: "expense", entrance: "instant", source: ADD_BUTTON });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname]);

  return (
    <ComposerContext value={{ request, open: setRequest, close: () => setRequest(null) }}>
      {children}
    </ComposerContext>
  );
}
