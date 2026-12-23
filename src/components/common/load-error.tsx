"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="flex flex-col items-start gap-4 border-y px-3 py-8">
      <p className="max-w-prose text-sm text-pretty">
        The figures couldn’t be loaded. The database may be waking up, so try again in a moment.
      </p>
      <Button variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}
