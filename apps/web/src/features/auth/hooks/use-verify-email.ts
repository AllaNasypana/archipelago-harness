'use client';

import { useMutation } from '@tanstack/react-query';
import { use, useEffect, useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import { postVerifyEmail } from '../requests/post-verify-email';
import { tokenQuerySchema } from '../schemas/token-query-schema';
import type { VerifyOutcome, VerifyViewer } from '../types';
import { verifyEmailView } from '../utils/verify-email-view';
import { broadcastEmailVerified } from '../utils/session-channel';

export function useVerifyEmail(
  query: Promise<Record<string, string | string[] | undefined>>,
  viewer: VerifyViewer,
) {
  const { locale } = useI18n();
  const { token } = tokenQuerySchema.parse(use(query));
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
    if (outcome === 'verified') broadcastEmailVerified();
    window.history.replaceState(null, '', `/${locale}/verify-email`);
  }

  return { view, action, isPending: mutation.isPending, headingRef, handleVerify };
}
