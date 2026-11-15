'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, type BaseSyntheticEvent } from 'react';
import { useForm, type UseFormRegister } from 'react-hook-form';
import { dismissErrorToast, showErrorToast, type ToastId } from '@/components/ui/error-toast';
import { formatMessage, useI18n } from '@/features/i18n';
import { signInSchema } from '../schemas/sign-in-schema';
import type { SignInOutcome, SignInRecovery, SignInValues } from '../types';
import { recoveryDestination } from '../utils/recovery-destination';
import { errorText, toSignInFailure } from '../utils/sign-in-failure';
import { toastOf } from '../utils/sign-in-toast';
import { useRetryCountdown } from './use-retry-countdown';

const nextMacrotask = () => new Promise<void>((resolve) => setTimeout(resolve));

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

export function useSignInForm({ recovery }: { recovery?: SignInRecovery } = {}) {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const countdown = useRetryCountdown();
  const toastId = useRef<ToastId | null>(null);
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const mutation = useMutation({ mutationFn: postSignIn });
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
    reValidateMode: 'onSubmit',
  });
  const { errors } = form.formState;
  const { signIn } = messages.auth;

  function clearToast() {
    if (toastId.current !== null) dismissErrorToast(toastId.current);
    toastId.current = null;
  }

  useEffect(() => clearToast, []);

  const isRecovery = recovery !== undefined;
  useEffect(() => {
    if (isRecovery) form.setFocus('email');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  /** Editing a field removes its error; it is checked again on the next submit only (AC-7). */
  const register: UseFormRegister<SignInValues> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  async function handleValid(values: SignInValues) {
    const outcome = await mutation.mutateAsync(values);
    if (outcome.ok) {
      hasSucceeded.current = true;
      router.replace(
        recovery ? recoveryDestination(recovery.returnTo, locale) : `/${locale}/dashboard`,
      );
      return;
    }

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
    await nextMacrotask(); // react-hook-form focuses in a timeout; the toast comes after it (AC-5)
    showToastOf(outcome);
  }

  function showToastOf(failure: Extract<SignInOutcome, { ok: false }>) {
    const content = toastOf(failure, messages);
    if (!content) return;
    clearToast();
    toastId.current = showErrorToast(content);
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSucceeded.current || countdown.remaining > 0) return;
    isLocked.current = true;
    clearToast();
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
    register,
    fieldErrors: {
      email: errors.email?.message && errorText(messages, errors.email.message),
      password: errors.password?.message && errorText(messages, errors.password.message),
    },
    isLoading,
    isWaiting,
    submitLabel: submitLabel(),
    submitName: isWaiting ? signIn.submit : undefined,
    onSubmit,
  };
}
