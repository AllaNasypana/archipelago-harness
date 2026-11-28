import { useLayoutEffect, useRef } from 'react';
import { useLeaveGuard } from './use-leave-guard';

/** Arms the leave guard while `isDirty`; `onDiscard` runs when the user chooses Discard Changes. */
export function useUnsavedChangesGuard(isDirty: boolean, onDiscard: () => void): void {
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
    arm(() => latestOnDiscard.current());
    return disarm;
  }, [isDirty, arm, disarm, leave]);
}
