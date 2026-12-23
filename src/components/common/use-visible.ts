import { useLayoutEffect, useState } from "react";

/**
 * Next.js keeps recent pages mounted but hidden. Anything that floats over a page
 * uses this to close when its page is put away.
 */
export function useVisible() {
  const [visible, setVisible] = useState(true);
  useLayoutEffect(() => {
    // Runs again when the page is brought back, which only an effect can notice.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true);
    return () => setVisible(false);
  }, []);
  return visible;
}
