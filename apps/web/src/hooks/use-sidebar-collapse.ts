import { useState } from 'react';

type Persist = (collapsed: boolean) => Promise<void> | void;

async function persistQuietly(persist: Persist, collapsed: boolean) {
  try {
    await persist(collapsed);
  } catch {
    // The sidebar keeps the new state; only the remembered value is lost.
  }
}

/** Local state flips first so the sidebar reacts at once, then the choice is persisted. */
export function useSidebarCollapse(initial: boolean, persist: Persist) {
  const [isCollapsed, setIsCollapsed] = useState(initial);

  function toggle() {
    const next = !isCollapsed;
    setIsCollapsed(next);
    void persistQuietly(persist, next);
  }

  return { isCollapsed, toggle };
}
