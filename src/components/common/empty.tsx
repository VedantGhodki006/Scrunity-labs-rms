import type { ReactNode } from "react";

/** Says what to do next, and holds the button to do it. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 border-y px-3 py-8">
      <p className="max-w-prose text-sm text-pretty text-muted-foreground">{children}</p>
      {action}
    </div>
  );
}
