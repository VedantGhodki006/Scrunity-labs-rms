"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useOptimistic, useState } from "react";
import type { Entrance } from "@/components/common/morph-dialog";
import { useVisible } from "@/components/common/use-visible";

/**
 * Which project is open. The address holds it, so links and the back button work.
 * The panel doesn't wait for the address: it opens on the click, using what the list already has.
 */
export function useProjectPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const visible = useVisible();
  const [projectId, setProjectId] = useOptimistic(params.get("project"));
  const [entrance, setEntrance] = useState<Entrance>("instant");

  function go(id: string | null) {
    const next = new URLSearchParams(params);
    if (id) next.set("project", id);
    else next.delete("project");
    const query = next.toString();
    startTransition(() => {
      setProjectId(id);
      const href = query ? `${pathname}?${query}` : pathname;
      if (id) router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    });
  }

  return {
    projectId: visible ? projectId : null,
    entrance,
    open(id: string, how: Entrance) {
      setEntrance(how);
      go(id);
    },
    close: () => go(null),
  };
}

export type ProjectPanelState = ReturnType<typeof useProjectPanel>;
