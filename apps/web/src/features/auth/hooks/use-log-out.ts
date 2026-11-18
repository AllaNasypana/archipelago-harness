'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { dismissErrorToast, showErrorToast, type ToastId } from '@/components/ui/error-toast';
import { useI18n } from '@/features/i18n';
import { SIGNED_OUT_CHANNEL, SIGNED_OUT_MESSAGE } from '../constants';
import type { LogOutOutcome } from '../types';
import { signedOutPath } from '../utils/signed-out-path';

/** The session is gone after `204` and after a server error (the BFF clears the cookie first); never rejects. */
async function postSignOut(): Promise<LogOutOutcome> {
  try {
    const response = await fetch('/api/auth/sign-out', { method: 'POST' });
    return response.status === 204 || response.status >= 500 ? 'signed-out' : 'failed';
  } catch {
    return 'failed';
  }
}

function broadcastSignedOut() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(SIGNED_OUT_CHANNEL);
  channel.postMessage(SIGNED_OUT_MESSAGE);
  channel.close();
}

export function useLogOut() {
  const { locale, messages } = useI18n();
  const toastId = useRef<ToastId | null>(null);
  const isLocked = useRef(false);
  const mutation = useMutation({ mutationFn: postSignOut });

  function clearToast() {
    if (toastId.current !== null) dismissErrorToast(toastId.current);
    toastId.current = null;
  }

  useEffect(() => clearToast, []);

  /** The lock is set synchronously; it and `isPending` stay set after success, as the page is about to be replaced. */
  async function handleLogOut() {
    if (isLocked.current) return;
    isLocked.current = true;
    clearToast();
    const outcome = await mutation.mutateAsync();
    if (outcome === 'signed-out') {
      broadcastSignedOut();
      window.location.replace(signedOutPath(locale));
      return;
    }
    toastId.current = showErrorToast({ tone: 'destructive', title: messages.errors.unexpected });
    isLocked.current = false;
  }

  const isPending = mutation.isPending || mutation.data === 'signed-out';

  return { isPending, handleLogOut };
}
