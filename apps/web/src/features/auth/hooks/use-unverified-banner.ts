'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import { useErrorToast } from './use-error-toast';
import { useSessionEndedRedirect } from './use-session-ended-redirect';

type DismissOutcome = 'dismissed' | 'session-ended' | 'failed';

/** Never rejects: a failed request, a throw and an unreadable answer are all `failed` (§10a). */
async function postDismiss(redirectIfEnded: (body: unknown) => boolean): Promise<DismissOutcome> {
  try {
    const response = await fetch('/api/auth/dismiss-unverified-banner', { method: 'POST' });
    if (response.status === 204) return 'dismissed';
    if (response.status !== 401) return 'failed';
    const body: unknown = await response.json();
    return redirectIfEnded(body) ? 'session-ended' : 'failed';
  } catch {
    return 'failed';
  }
}

/** Hides at once and posts once; a failed request brings the banner back with a toast and focus. */
export function useUnverifiedBanner() {
  const { messages } = useI18n();
  const { show, clear } = useErrorToast();
  const redirectIfEnded = useSessionEndedRedirect();
  const [isDismissed, setIsDismissed] = useState(false);
  const shouldFocusButton = useRef(false);
  const isLocked = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const mutation = useMutation({ mutationFn: () => postDismiss(redirectIfEnded) });

  useEffect(() => {
    if (isDismissed || !shouldFocusButton.current) return;
    shouldFocusButton.current = false;
    buttonRef.current?.focus();
  }, [isDismissed]);

  /** The lock is set synchronously and kept after success, so a second click sends nothing. */
  async function dismiss() {
    if (isLocked.current) return;
    isLocked.current = true;
    clear();
    setIsDismissed(true);
    document.querySelector<HTMLElement>('main h1')?.focus();
    const outcome = await mutation.mutateAsync();
    if (outcome !== 'failed') return;
    shouldFocusButton.current = true;
    setIsDismissed(false);
    show({ tone: 'destructive', title: messages.errors.unexpected });
    isLocked.current = false;
  }

  return { isDismissed, dismiss, buttonRef, titleId };
}
