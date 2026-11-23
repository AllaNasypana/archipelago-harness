'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, type BaseSyntheticEvent } from 'react';
import { useForm, type UseFormRegister } from 'react-hook-form';
import { formatMessage, useI18n } from '@/features/i18n';
import { forgotPasswordSchema } from '../schemas/forgot-password-schema';
import type { ForgotPasswordValues } from '../types';
import { toPasswordResetToast } from '../utils/password-reset-outcome';
import { errorText } from '../utils/sign-in-failure';
import { useErrorToast } from './use-error-toast';
import { usePasswordResetRequest } from './use-password-reset-request';
import { useRetryCountdown } from './use-retry-countdown';

const nextMacrotask = () => new Promise<void>((resolve) => setTimeout(resolve));

export function useForgotPasswordForm({
  initialEmail,
  onSent,
}: {
  initialEmail: string;
  onSent: (email: string) => void;
}) {
  const { messages } = useI18n();
  const countdown = useRetryCountdown();
  const errorToast = useErrorToast();
  const isLocked = useRef(false);
  const hasSent = useRef(false);
  const emailInput = useRef<HTMLInputElement | null>(null);
  const mutation = usePasswordResetRequest();
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
    reValidateMode: 'onSubmit',
  });
  const { forgotPassword } = messages.auth;

  useEffect(() => {
    if (initialEmail !== '') emailInput.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  /** Editing the field removes its error; it is checked again on the next submit only. */
  const register: UseFormRegister<ForgotPasswordValues> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      ref: (element: HTMLInputElement | null) => {
        emailInput.current = element;
        field.ref(element);
      },
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  async function handleValid(values: ForgotPasswordValues) {
    const outcome = await mutation.mutateAsync(values.email);
    if (outcome.ok) {
      hasSent.current = true;
      onSent(values.email);
      return;
    }
    if (outcome.kind === 'validation_failed') {
      form.setError(
        'email',
        { type: 'server', message: outcome.fieldErrors.email?.[0] },
        { shouldFocus: true },
      );
      return;
    }
    if (outcome.kind === 'rate_limited' && outcome.seconds !== null) {
      countdown.start(outcome.seconds);
    }
    form.setFocus('email');
    await nextMacrotask(); // react-hook-form focuses in a timeout; the toast comes after it
    const content = toPasswordResetToast(outcome, messages);
    if (content) errorToast.show(content);
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSent.current || countdown.remaining > 0) return;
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
  const { message } = form.formState.errors.email ?? {};

  function submitLabel() {
    if (isLoading) return forgotPassword.submitting;
    if (isWaiting) {
      return formatMessage(forgotPassword.submitWaiting, { seconds: countdown.remaining });
    }
    return forgotPassword.submit;
  }

  return {
    register,
    fieldError: message && errorText(messages, message),
    isLoading,
    isWaiting,
    submitLabel: submitLabel(),
    submitName: isWaiting ? forgotPassword.submit : undefined,
    onSubmit,
  };
}
