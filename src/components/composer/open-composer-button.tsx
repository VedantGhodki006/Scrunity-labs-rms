"use client";

import { Button } from "@/components/ui/button";
import { fromKeyboard } from "@/lib/motion";
import { useComposer, type Mode } from "./composer-context";

export function OpenComposerButton({ mode }: { mode: Mode }) {
  const { open } = useComposer();
  const source = `empty-${mode}`;
  return (
    <Button
      variant="outline"
      data-composer-source={source}
      onClick={(event) => open({ mode, source, entrance: fromKeyboard(event) ? "instant" : "fade" })}
    >
      {mode === "expense" ? "Add expense" : "Record payment"}
    </Button>
  );
}
