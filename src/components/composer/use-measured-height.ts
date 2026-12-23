import { useEffect, useState } from "react";

/** The laid-out height of an element, unaffected by any scaling on its parents. */
export function useMeasuredHeight() {
  const [node, ref] = useState<HTMLElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [ref, height] as const;
}
