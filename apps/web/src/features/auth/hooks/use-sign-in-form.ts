'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, useState, type BaseSyntheticEvent } from 'react';
import { useForm } from 'react-hook-form';
import { formatMessage, useI18n, type Messages } from '@/features/i18n';
import { signInSchema } from '../schemas/sign-in-schema';
import type { SignInFailure, SignInNotice, SignInOutcome, SignInValues } from '../types';
import { errorText, toSignInFailure } from '../utils/sign-in-failure';
import { useRetryCountdown } from './use-retry-countdown';

/** Returns failures as values, so `mutateAsync` never rejects. */
async function postSignIn(values: SignInValues): Promise<SignInOutcome> {
  try {
    const response = await fetch('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (response.status === 204) return { ok: true };
    const body: unknown = await response.json().catch(() => null);
    const retryAfter = response.headers.get('Retry-After');
    return { ok: false, ...toSignInFailure(response.status, body, retryAfter) };
  } catch {
    return { ok: false, kind: 'unexpected' };
  }
}

/** The alert's view model; the screen-reader text of a countdown carries no changing number (F3). */
function noticeOf(
  failure: SignInFailure | null,
  remaining: number,
  messages: Messages,
): SignInNotice | null {
  const { signIn } = messages.auth;
  switch (failure?.kind) {
    case 'invalid_credentials':
    case 'unexpected':
      return { tone: 'destructive', title: messages.errors[failure.kind] };
    case 'rate_limited':
      if (failure.seconds === null) {
        return {
          tone: 'warning',
          title: signIn.rateLimitedTitle,
          visibleText: signIn.rateLimitedWaitUnknown,
        };
      }
      if (remaining === 0) return null;
      return {
        tone: 'warning',
        title: signIn.rateLimitedTitle,
        visibleText: formatMessage(signIn.rateLimitedWait, { seconds: remaining }),
        announcedText: signIn.rateLimitedWaitUnknown,
      };
    default:
      return null;
  }
}

export function useSignInForm() {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const countdown = useRetryCountdown();
  const [failure, setFailure] = useState<SignInFailure | null>(null);
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const mutation = useMutation({ mutationFn: postSignIn });
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors } = form.formState;
  const { signIn } = messages.auth;

  async function handleValid(values: SignInValues) {
    setFailure(null);
    const outcome = await mutation.mutateAsync(values);
    if (outcome.ok) {
      hasSucceeded.current = true;
      router.replace(`/${locale}/dashboard`);
      return;
    }

    setFailure(outcome);
    form.resetField('password');
    if (outcome.kind === 'validation_failed') {
      Object.entries(outcome.fieldErrors).forEach(([field, codes], index) => {
        form.setError(
          field as keyof SignInValues,
          { type: 'server', message: codes?.[0] },
          { shouldFocus: index === 0 },
        );
      });
      return;
    }
    if (outcome.kind === 'rate_limited' && outcome.seconds !== null) {
      countdown.start(outcome.seconds);
    }
    form.setFocus('password');
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSucceeded.current || countdown.remaining > 0) return;
    isLocked.current = true;
    try {
      await form.handleSubmit(handleValid)();
    } finally {
      isLocked.current = false;
    }
  }

  const isWaiting = countdown.remaining > 0;
  const isLoading = form.formState.isSubmitting || mutation.data?.ok === true;

  function submitLabel() {
    if (isLoading) return signIn.submitting;
    if (isWaiting) return formatMessage(signIn.submitWaiting, { seconds: countdown.remaining });
    return signIn.submit;
  }

  return {
    register: form.register,
    fieldErrors: {
      email: errors.email?.message && errorText(messages, errors.email.message),
      password: errors.password?.message && errorText(messages, errors.password.message),
    },
    isLoading,
    isWaiting,
    submitLabel: submitLabel(),
    notice: noticeOf(failure, countdown.remaining, messages),
    onSubmit,
  };
}
