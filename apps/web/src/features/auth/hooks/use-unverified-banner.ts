'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import { postDismissUnverifiedBanner } from '../requests/post-dismiss-unverified-banner';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';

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
  const mutation = useMutation({ mutationFn: () => postDismissUnverifiedBanner(redirectIfEnded) });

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
