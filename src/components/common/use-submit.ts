import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/validation";
import { attempt } from "../shell/ledger-provider";

/** For writes that wait for the server: a pending state, and the error to show beside the button. */
export function useSubmit() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(action: () => Promise<ActionResult>, onDone?: () => void) {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await attempt(action);
      if (!result.ok) return setError(result.error);
      if (result.sharesCleared) {
        toast("The split was removed, because the total or the group changed. Split the amount again if you need it.", {
          duration: 10_000,
        });
      }
      onDone?.();
    });
  }

  return { pending, error, setError, submit };
}
