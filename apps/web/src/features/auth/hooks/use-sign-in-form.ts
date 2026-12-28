'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRef, type BaseSyntheticEvent } from 'react';
import { useForm, type UseFormRegister } from 'react-hook-form';
import { useMountEffect } from '@/hooks/use-mount-effect';
import { errorText, formatMessage, useI18n } from '@/features/i18n';
import { postSignIn } from '../requests/post-sign-in';
import { signInSchema } from '../schemas/sign-in-schema';
import type { SignInOutcome, SignInRecovery, SignInValues } from '../types';
import { recoveryDestination } from '../utils/recovery-destination';
import { toastOf } from '../utils/sign-in-toast';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRetryCountdown } from './use-retry-countdown';

export function useSignInForm({ recovery }: { recovery?: SignInRecovery } = {}) {
  const { locale, messages } = useI18n();
  const { disarm } = useLeaveGuard();
  const countdown = useRetryCountdown();
  const errorToast = useErrorToast();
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

  const isRecovery = recovery !== undefined;
  useMountEffect(() => {
    if (isRecovery) form.setFocus('email');
  });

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
      // A new document: nothing the tab kept for the previous session stays (D-08-21).
      disarm();
      window.location.replace(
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
    if (content) errorToast.show(content);
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSucceeded.current || countdown.remaining > 0) return;
    isLocked.current = true;
    errorToast.clear();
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
