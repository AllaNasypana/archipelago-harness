'use client';

import { use, useEffect, useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import { tokenQuerySchema } from '../schemas/token-query-schema';
import type { ConfirmPasswordResetLinkFailure, ResetPasswordView } from '../types';

export function useResetPassword(query: Promise<Record<string, string | string[] | undefined>>) {
  const { locale } = useI18n();
  const { token } = tokenQuerySchema.parse(use(query));
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A new object per answer: a repeated answer still moves focus. A view shown on first render
  // has no answer, so it does not move focus.
  const [answer, setAnswer] = useState<{ kind: 'expired' | 'invalid' } | null>(null);
  const view: ResetPasswordView = token === undefined ? 'invalid' : (answer?.kind ?? 'form');

  useEffect(() => {
    if (view !== 'form') window.history.replaceState(null, '', `/${locale}/reset-password`);
  }, [view, locale]);

  useEffect(() => {
    if (answer) headingRef.current?.focus();
  }, [answer]);

  function handleLinkFailure(kind: ConfirmPasswordResetLinkFailure) {
    setAnswer({ kind: kind === 'link_expired' ? 'expired' : 'invalid' });
  }

  return { token, view, headingRef, handleLinkFailure };
}
