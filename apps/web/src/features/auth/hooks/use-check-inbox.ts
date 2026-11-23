'use client';

import { useEffect, useRef } from 'react';
import { useI18n } from '@/features/i18n';
import { RESEND_COOLDOWN_SECONDS } from '../constants';
import { toPasswordResetToast } from '../utils/password-reset-outcome';
import { useErrorToast } from './use-error-toast';
import { usePasswordResetRequest } from './use-password-reset-request';
import { useRetryCountdown } from './use-retry-countdown';

export function useCheckInbox(email: string) {
  const { messages } = useI18n();
  const countdown = useRetryCountdown();
  const errorToast = useErrorToast();
  const isLocked = useRef(false);
  const mutation = usePasswordResetRequest();
  const { forgotPassword } = messages.auth;

  /** The first request was just sent, so Resend starts waiting (BR-004). */
  useEffect(() => {
    countdown.start(RESEND_COOLDOWN_SECONDS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  /** The lock is set synchronously: an `aria-disabled` button alone cannot stop two clicks in one tick. */
  async function handleResend() {
    if (isLocked.current || countdown.remaining > 0) return;
    isLocked.current = true;
    errorToast.clear();
    try {
      const outcome = await mutation.mutateAsync(email);
      if (outcome.ok) {
        countdown.start(RESEND_COOLDOWN_SECONDS);
        errorToast.show({ tone: 'info', title: forgotPassword.inbox.resendSent });
        return;
      }
      if (outcome.kind === 'rate_limited' && outcome.seconds !== null) {
        countdown.start(outcome.seconds);
      }
      const content = toPasswordResetToast(outcome, messages);
      errorToast.show(content ?? { tone: 'destructive', title: messages.errors.unexpected });
    } finally {
      isLocked.current = false;
    }
  }

  return {
    isPending: mutation.isPending,
    isWaiting: countdown.remaining > 0,
    seconds: countdown.remaining,
    handleResend,
  };
}
