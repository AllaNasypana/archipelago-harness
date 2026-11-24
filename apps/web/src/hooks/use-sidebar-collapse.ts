import { useState } from 'react';
import { runQuietly } from '@/lib/utils/run-quietly';

type Persist = (collapsed: boolean) => Promise<void> | void;

/** Local state flips first so the sidebar reacts at once, then the choice is persisted. */
export function useSidebarCollapse(initial: boolean, persist: Persist) {
  const [isCollapsed, setIsCollapsed] = useState(initial);

  function toggle() {
    const next = !isCollapsed;
    setIsCollapsed(next);
    // The sidebar keeps the new state; only the remembered value is lost on a failure.
    void runQuietly(() => persist(next));
  }

  return { isCollapsed, toggle };
}
