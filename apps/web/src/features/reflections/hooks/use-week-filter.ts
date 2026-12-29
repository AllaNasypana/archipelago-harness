import { useState } from 'react';
import type { AttentionSeries, AttentionView } from '../types';

/**
 * The view of Weekly Attention and the series switched off, kept by key, also for a series that is
 * not in the week at the moment.
 */
export function useWeekFilter(series: AttentionSeries[]) {
  const [view, showView] = useState<AttentionView>('day');
  const [offKeys, setOffKeys] = useState<ReadonlySet<string>>(new Set<string>());
  const filtered = series.map((one) => ({ ...one, isShown: !offKeys.has(one.key) }));
  const isAllShown = filtered.every((one) => one.isShown);
  const isNoneShown = filtered.every((one) => !one.isShown);

  function toggle(key: string) {
    setOffKeys((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  /** Select all keeps the focus while disabled, so a press then still comes here. */
  function selectAll() {
    if (!isAllShown) setOffKeys(new Set<string>());
  }

  return { view, showView, series: filtered, isAllShown, isNoneShown, toggle, selectAll };
}
