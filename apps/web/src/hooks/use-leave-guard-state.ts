import { useEffect, useRef, useState, type ComponentProps } from 'react';
import type { UnsavedChangesDialog } from '@/components/ui/unsaved-changes-dialog';
import { isOnSentinel, pushSentinel } from '@/lib/utils/history-sentinel';
import { attachLeaveListeners } from '@/lib/utils/leave-listeners';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import { restoreFocus } from '@/lib/utils/restore-focus';
import type { LeaveGuard } from '@/providers/leave-guard-context';

type LeaveGuardDialogProps = ComponentProps<typeof UnsavedChangesDialog>;

type HeldRequest = { action: () => void; origin: HTMLElement | null; isFromBack: boolean };

/** Without a `popstate` after `history.back()`, Discard still goes on after this long. */
const LEAVE_FALLBACK_MS = 500;

/** The guard's state and its one dialog; the history rules are in the story spec ("Guard state"). */
export function useLeaveGuardState(): { guard: LeaveGuard; dialog: LeaveGuardDialogProps } {
  const [held, setHeld] = useState<HeldRequest | null>(null);
  const isArmed = useRef(false);
  const discardHandler = useRef<() => void>(() => {});
  const detachListeners = useRef<(() => void) | null>(null);
  const pendingLeave = useRef<Promise<void> | null>(null);
  const version = useRef(0);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const isFocusKept = useRef(false);

  useEffect(
    () => () => {
      detachListeners.current?.();
      detachListeners.current = null;
    },
    [],
  );

  function handleBack() {
    setHeld({ action: () => window.history.back(), origin: null, isFromBack: true });
  }

  function activate() {
    isArmed.current = true;
    detachListeners.current ??= attachLeaveListeners({ onBack: handleBack });
    if (!isOnSentinel()) pushSentinel();
  }

  function arm(onDiscard: () => void) {
    discardHandler.current = onDiscard;
    version.current += 1;
    const armedVersion = version.current;
    if (!pendingLeave.current) {
      activate();
      return;
    }
    void pendingLeave.current.then(() => {
      if (version.current === armedVersion) activate();
    });
  }

  function disarm() {
    version.current += 1;
    isArmed.current = false;
    detachListeners.current?.();
    detachListeners.current = null;
  }

  function leave(): Promise<void> {
    disarm();
    if (!isOnSentinel()) return Promise.resolve();
    const leaving: Promise<void> = new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(fallback);
        window.removeEventListener('popstate', onPopState);
        resolve();
      };
      // Next.js handles its own popstate first; the held navigation then ends on the final URL.
      const onPopState = () => void nextMacrotask().then(finish);
      const fallback = setTimeout(finish, LEAVE_FALLBACK_MS);
      window.addEventListener('popstate', onPopState, { once: true });
      window.history.back();
    }).then(() => {
      if (pendingLeave.current === leaving) pendingLeave.current = null;
    });
    pendingLeave.current = leaving;
    return leaving;
  }

  function request(action: () => void) {
    if (!isArmed.current) {
      action();
      return;
    }
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setHeld({ action, origin, isFromBack: false });
  }

  function handleStay() {
    if (!held) return;
    setHeld(null);
    isFocusKept.current = false;
    focusOrigin.current = held.origin;
    if (held.isFromBack) pushSentinel();
  }

  async function handleDiscard() {
    if (!held) return;
    setHeld(null);
    isFocusKept.current = true;
    discardHandler.current();
    await leave();
    held.action();
  }

  function handleCloseAutoFocus(event: Event) {
    event.preventDefault();
    if (!isFocusKept.current) restoreFocus(focusOrigin.current);
  }

  // Built once: these functions read only refs and `setHeld`, so the first render's stay valid.
  const [guard] = useState<LeaveGuard>(() => ({
    arm,
    disarm,
    leave,
    request,
    isArmed: () => isArmed.current,
  }));

  return {
    guard,
    dialog: {
      open: held !== null,
      onStay: handleStay,
      onDiscard: () => void handleDiscard(),
      onCloseAutoFocus: handleCloseAutoFocus,
    },
  };
}
