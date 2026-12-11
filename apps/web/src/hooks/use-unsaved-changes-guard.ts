import { useLayoutEffect, useRef } from 'react';
import type { GuardScope } from '@/providers/leave-guard-context';
import { useLeaveGuard } from './use-leave-guard';

/** Arms the leave guard while `isDirty`; `onDiscard` runs when the user chooses Discard Changes. */
export function useUnsavedChangesGuard(
  isDirty: boolean,
  onDiscard: () => void,
  scope: GuardScope = 'page',
): void {
  const { arm, disarm, leave } = useLeaveGuard();
  const latestOnDiscard = useRef(onDiscard);

  useLayoutEffect(() => {
    latestOnDiscard.current = onDiscard;
  });

  useLayoutEffect(() => {
    if (!isDirty) {
      void leave();
      return;
    }
    arm(() => latestOnDiscard.current(), scope);
    return disarm;
  }, [isDirty, scope, arm, disarm, leave]);
}
