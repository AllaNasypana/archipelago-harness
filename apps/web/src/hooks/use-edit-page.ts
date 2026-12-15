'use client';

import { useRemountFocus } from '@/hooks/use-remount-focus';
import { useStaleEdit } from '@/hooks/use-stale-edit';

/** An Edit page: the "changed elsewhere" state and the focus kept over a remount. */
export function useEditPage(version: number) {
  const { isStale, onStale, onSubmitStart } = useStaleEdit(version);
  const focus = useRemountFocus(version, isStale);
  return { isStale, onStale, onSubmitStart, focus };
}
