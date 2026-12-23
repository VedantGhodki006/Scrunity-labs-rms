"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const STALE_AFTER = 60_000;

/** Teammates change the same figures, so refresh them when someone comes back to the tab. */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    let hiddenAt = 0;
    function onChange() {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > STALE_AFTER) router.refresh();
    }
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);
  return null;
}
