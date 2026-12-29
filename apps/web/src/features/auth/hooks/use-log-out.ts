'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { dismissErrorToast, showErrorToast, type ToastId } from '@/components/ui/error-toast';
import { useI18n } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { savesEnded, setSigningOut } from '@/lib/utils/running-saves';
import { postSignOut } from '../requests/post-sign-out';
import { signedOutPath } from '../utils/signed-out-path';
import { broadcastSignedOut } from '../utils/session-channel';

export function useLogOut() {
  const { locale, messages } = useI18n();
  const toastId = useRef<ToastId | null>(null);
  const isLocked = useRef(false);
  const mutation = useMutation({ mutationFn: postSignOut });
  const { request } = useLeaveGuard();

  function clearToast() {
    if (toastId.current !== null) dismissErrorToast(toastId.current);
    toastId.current = null;
  }

  useEffect(() => clearToast, []);

  /** The lock is set synchronously; it and `isPending` stay set after success, as the page is about to be replaced. */
  async function logOut() {
    if (isLocked.current) return;
    isLocked.current = true;
    clearToast();
    // The saves still running go out before the session ends.
    setSigningOut(true);
    await savesEnded();
    const outcome = await mutation.mutateAsync();
    if (outcome === 'signed-out') {
      broadcastSignedOut();
      window.location.replace(signedOutPath(locale));
      return;
    }
    setSigningOut(false);
    toastId.current = showErrorToast({ tone: 'destructive', title: messages.errors.unexpected });
    isLocked.current = false;
  }

  function handleLogOut() {
    request(() => void logOut());
  }

  const isPending = mutation.isPending || mutation.data === 'signed-out';

  return { isPending, handleLogOut };
}
