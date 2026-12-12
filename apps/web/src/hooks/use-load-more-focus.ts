'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { focusRowLink } from '@/lib/utils/focus-row-link';
import { isLoadMoreControl } from '@/lib/utils/is-load-more-control';
import type { LoadMoreFocusPlan } from '@/types/load-more';

/**
 * The focus after the last page of a Load More list: when the focus was on the control that loaded
 * it, it moves to the name link of the first new row, or to its row header when the rows have no
 * link (D-03-44). `planFocus` is called on activation.
 */
export function useLoadMoreFocus({
  key,
  isFetching,
  hasMore,
  count,
}: {
  key: string;
  isFetching: boolean;
  hasMore: boolean;
  count: number;
}): { rootRef: RefObject<HTMLDivElement | null>; planFocus: () => void } {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const focusPlan = useRef<LoadMoreFocusPlan | null>(null);

  useEffect(() => {
    const plan = focusPlan.current;
    if (!plan || isFetching) return;
    focusPlan.current = null;
    plan.stop();
    if (plan.key !== key || plan.movedAway || hasMore || count <= plan.firstNewIndex) return;
    focusRowLink(rootRef.current, plan.firstNewIndex);
  }, [isFetching, hasMore, key, count]);

  function planFocus() {
    const control = document.activeElement;
    if (!isLoadMoreControl(control, rootRef.current)) return;
    const plan: LoadMoreFocusPlan = {
      key,
      firstNewIndex: count,
      movedAway: false,
      stop: () => {
        document.removeEventListener('focusin', onFocusIn);
        control.removeEventListener('focusout', onFocusOut);
      },
    };
    function onFocusIn(event: FocusEvent) {
      if (event.target !== control) plan.movedAway = true;
    }
    /**
     * Focus to the body fires no focusin. Chrome fires focusout on a control that is leaving the DOM
     * while it is still connected, so the decision waits a microtask: only a control that stays
     * connected means the user moved away.
     */
    function onFocusOut(event: FocusEvent) {
      const { target } = event;
      if (!(target instanceof Node)) return;
      queueMicrotask(() => {
        if (target.isConnected) plan.movedAway = true;
      });
    }
    focusPlan.current?.stop();
    document.addEventListener('focusin', onFocusIn);
    control.addEventListener('focusout', onFocusOut);
    focusPlan.current = plan;
  }

  return { rootRef, planFocus };
}
