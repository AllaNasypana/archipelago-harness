'use client';

import { useMutation } from '@tanstack/react-query';
import { use, useEffect, useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import { verifyEmailQuerySchema } from '../schemas/verify-email-query-schema';
import type { VerifyOutcome, VerifyViewer } from '../types';
import { verifyEmailView } from '../utils/verify-email-view';
import { verifyOutcome } from '../utils/verify-outcome';

/** One same-origin POST; never rejects and never logs, so the token stays out of every log. */
async function postVerifyEmail(token: string): Promise<VerifyOutcome> {
  try {
    const response = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
    return verifyOutcome(response.status, body);
  } catch {
    return 'server_error';
  }
}

export function useVerifyEmail(
  query: Promise<Record<string, string | string[] | undefined>>,
  viewer: VerifyViewer,
) {
  const { locale } = useI18n();
  const { token } = verifyEmailQuerySchema.parse(use(query));
  const mutation = useMutation({ mutationFn: postVerifyEmail });
  const isLocked = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A new object per answer: a repeated server error still moves focus (D2). `mutation.data` is
  // reset while a retry is pending, so the view cannot come from it (D1).
  const [answer, setAnswer] = useState<{ outcome: VerifyOutcome } | null>(null);

  useEffect(() => {
    if (answer) headingRef.current?.focus();
  }, [answer]);

  const { view, action } = verifyEmailView(token, answer?.outcome, viewer);

  /** The lock is set synchronously; only a server error releases it (the other actions are links). */
  async function handleVerify() {
    if (token === undefined || isLocked.current) return;
    isLocked.current = true;
    const outcome = await mutation.mutateAsync(token);
    setAnswer({ outcome });
    if (outcome === 'server_error') {
      isLocked.current = false;
      return;
    }
    window.history.replaceState(null, '', `/${locale}/verify-email`);
  }

  return { view, action, isPending: mutation.isPending, headingRef, handleVerify };
}
