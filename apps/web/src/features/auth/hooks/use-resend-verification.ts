'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { showErrorToast } from '@/components/ui/error-toast';
import { useI18n } from '@/features/i18n';
import { ACCOUNT_EMAIL_HEADING_ID, RESEND_COOLDOWN_SECONDS } from '../constants';
import { postResendVerification } from '../requests/post-resend-verification';
import type { ResendOutcome } from '../types';
import { toResendToast } from '../utils/resend-outcome';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useRetryCountdown } from './use-retry-countdown';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';

export function useResendVerification() {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const countdown = useRetryCountdown();
  const errorToast = useErrorToast();
  const redirectIfEnded = useSessionEndedRedirect();
  const isLocked = useRef(false);
  const [hasSent, setHasSent] = useState(false);
  const hintId = useId();
  const mutation = useMutation({
    mutationFn: () => postResendVerification(locale, redirectIfEnded),
  });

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
