import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import type { UnsavedChangesDialog } from '@/components/ui/unsaved-changes-dialog';
import { isOnSentinel, markSentinel, pushSentinel } from './history-sentinel';
import { attachBackListener, attachUnloadConfirm } from './leave-listeners';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import { setRereadHold } from '@/lib/utils/page-reread-store';
import { restoreFocus } from '@/lib/utils/restore-focus';
import type { GuardScope, LeaveGuard } from '@/providers/leave-guard-context';

type LeaveGuardDialogProps = ComponentProps<typeof UnsavedChangesDialog>;

type HeldRequest = { action: () => void; origin: HTMLElement | null; isFromBack: boolean };

/** Without a `popstate` after `history.back()`, Discard still goes on after this long. */
const LEAVE_FALLBACK_MS = 500;

/**
 * The guard's state and its one dialog; the history rules are in the story spec ("Guard state").
 */
export function useLeaveGuardState(): { guard: LeaveGuard; dialog: LeaveGuardDialogProps } {
  const rereadOwner = useId();
  const [held, setHeld] = useState<HeldRequest | null>(null);
  /** The scope of the last arming; it stays while the question fades out. */
  const [scope, setScope] = useState<GuardScope>('page');
  const isArmed = useRef(false);
  const discardHandler = useRef<() => void>(() => {});
  const heldRef = useRef<HeldRequest | null>(null);
  const detachUnload = useRef<(() => void) | null>(null);
  const detachBack = useRef<(() => void) | null>(null);
  const pendingLeave = useRef<Promise<void> | null>(null);
  const version = useRef(0);
  /** `arm()` calls waiting for a pending leave; a `disarm()` must cancel them. */
  const queuedArms = useRef(0);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const isFocusKept = useRef(false);
  /** The current entry is the sentinel this guard pushed last and nothing popped since. */
  const isSentinelUp = useRef(false);

  useEffect(
    () => () => {
      detachAll();
      setRereadHold(rereadOwner, false);
    },
    [rereadOwner],
  );

  /** A page re-read waits while the guard is armed or its leave still steps back (D-05-19). */
  function syncHold() {
    setRereadHold(rereadOwner, isArmed.current || pendingLeave.current !== null);
  }

  function holdRequest(request: HeldRequest | null) {
    heldRef.current = request;
    setHeld(request);
  }

  function detachAll() {
    detachUnload.current?.();
    detachUnload.current = null;
    detachBack.current?.();
    detachBack.current = null;
  }

  function handleBack() {
    isSentinelUp.current = false;
    holdRequest({ action: () => window.history.back(), origin: null, isFromBack: true });
  }

  function activate() {
    isArmed.current = true;
    detachUnload.current ??= attachUnloadConfirm();
    detachBack.current ??= attachBackListener(handleBack);
    if (!isOnSentinel()) pushSentinel();
    isSentinelUp.current = true;
    syncHold();
  }

  /** A page re-read replaces the entry's state; the marker goes back, nothing is pushed. */
  function remarkSentinel() {
    if (isArmed.current && isSentinelUp.current && !isOnSentinel()) markSentinel();
  }

  function arm(onDiscard: () => void, armedScope: GuardScope = 'page') {
    discardHandler.current = onDiscard;
    setScope(armedScope);
    version.current += 1;
    const armedVersion = version.current;
    if (!pendingLeave.current) {
      activate();
      return;
    }
    queuedArms.current += 1;
    void pendingLeave.current.then(() => {
      queuedArms.current -= 1;
      if (version.current === armedVersion) activate();
    });
  }

  /**
   * Changes `version` only when something is armed or waiting to arm, so a form that unmounts
   * after Discard Changes does not cancel the exit Discard is about to run.
   */
  function disarm() {
    if (isArmed.current || queuedArms.current > 0) version.current += 1;
    isArmed.current = false;
    detachAll();
    if (heldRef.current) {
      holdRequest(null);
      isFocusKept.current = true;
    }
    syncHold();
  }

  /** One history step at a time: a pop already under way is shared, not repeated. */
  function popSentinel(): Promise<void> {
    if (pendingLeave.current) return pendingLeave.current;
    isSentinelUp.current = false;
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
      syncHold();
    });
    pendingLeave.current = leaving;
    syncHold();
    return leaving;
  }

  /** Always changes `version`: a second `leave()` cancels the exit a Discard still holds. */
  function leave(): Promise<void> {
    version.current += 1;
    disarm();
    return popSentinel();
  }

  /**
   * Sentinel off, still armed: in-app exits ask and `beforeunload` is confirmed, Back is not
   * caught.
   */
  function dropSentinel(): Promise<void> {
    if (heldRef.current) {
      focusOrigin.current = heldRef.current.origin;
      isFocusKept.current = false;
      holdRequest(null);
    }
    detachBack.current?.();
    detachBack.current = null;
    return popSentinel();
  }

  function request(action: () => void) {
    if (!isArmed.current) {
      action();
      return;
    }
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    holdRequest({ action, origin, isFromBack: false });
  }

  function handleStay() {
    if (!held) return;
    holdRequest(null);
    isFocusKept.current = false;
    focusOrigin.current = held.origin;
    if (held.isFromBack) {
      pushSentinel();
      isSentinelUp.current = true;
    }
  }

  async function handleDiscard() {
    if (!held) return;
    holdRequest(null);
    isFocusKept.current = true;
    discardHandler.current();
    const leaving = leave();
    const leftVersion = version.current;
    await leaving;
    if (version.current !== leftVersion) return;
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
    dropSentinel,
    remarkSentinel,
    request,
    isArmed: () => isArmed.current,
  }));

  return {
    guard,
    dialog: {
      open: held !== null,
      scope,
      onStay: handleStay,
      onDiscard: () => void handleDiscard(),
      onCloseAutoFocus: handleCloseAutoFocus,
    },
  };
}
