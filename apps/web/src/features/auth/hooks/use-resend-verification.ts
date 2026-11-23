'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { showErrorToast } from '@/components/ui/error-toast';
import { useI18n } from '@/features/i18n';
import { ACCOUNT_EMAIL_HEADING_ID, RESEND_COOLDOWN_SECONDS } from '../constants';
import type { Locale } from '@/features/i18n';
import type { ResendOutcome } from '../types';
import { toResendOutcome, toResendToast } from '../utils/resend-outcome';
import { useErrorToast } from './use-error-toast';
import { useRetryCountdown } from './use-retry-countdown';
import { useSessionEndedRedirect } from './use-session-ended-redirect';

/** Returns failures as values, so `mutateAsync` never rejects. */
async function postResend(
  locale: Locale,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ResendOutcome> {
  try {
    const response = await fetch('/api/account/verification-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale }),
    });
    if (response.status === 204) return { kind: 'sent' };
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 401) {
      return redirectIfEnded(body) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toResendOutcome(body, response.headers.get('Retry-After'));
  } catch {
    return { kind: 'unexpected' };
  }
}

export function useResendVerification() {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const countdown = useRetryCountdown();
  const errorToast = useErrorToast();
  const redirectIfEnded = useSessionEndedRedirect();
  const isLocked = useRef(false);
  const [hasSent, setHasSent] = useState(false);
  const hintId = useId();
  const mutation = useMutation({ mutationFn: () => postResend(locale, redirectIfEnded) });

  /** The refreshed page drops this component, so the notice bypasses `useErrorToast` (it dismisses on unmount). */
  function handleAlreadyVerified(outcome: ResendOutcome) {
    document.getElementById(ACCOUNT_EMAIL_HEADING_ID)?.focus();
    router.refresh();
    const content = toResendToast(outcome, messages);
    if (content) showErrorToast(content);
  }

  /** The lock is set synchronously; it stays set only when the page is replaced or refreshed. */
  async function handleResend() {
    if (isLocked.current || countdown.remaining > 0) return;
    isLocked.current = true;
    errorToast.clear();
    const outcome = await mutation.mutateAsync();

    if (outcome.kind === 'session_ended') return;
    if (outcome.kind === 'already_verified') {
      handleAlreadyVerified(outcome);
      return;
    }
    if (outcome.kind === 'sent') {
      setHasSent(true);
      countdown.start(RESEND_COOLDOWN_SECONDS);
    } else if (outcome.kind === 'rate_limited') {
      setHasSent(false);
      if (outcome.seconds !== null) countdown.start(outcome.seconds);
    }
    const content = toResendToast(outcome, messages);
    if (content) errorToast.show(content);
    isLocked.current = false;
  }

  const isWaiting = countdown.remaining > 0;

  return {
    isPending: mutation.isPending,
    isWaiting,
    isSent: hasSent && isWaiting,
    seconds: countdown.remaining,
    hintId,
    handleResend,
  };
}
