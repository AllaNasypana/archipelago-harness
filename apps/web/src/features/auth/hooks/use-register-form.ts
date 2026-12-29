'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError, type UseFormRegister } from 'react-hook-form';
import { errorText, formatMessage, useI18n } from '@/features/i18n';
import { REGISTER_FIELDS } from '../constants';
import { postRegister } from '../requests/post-register';
import { registerSchema } from '../schemas/register-schema';
import type { RegisterFormInput, RegisterValues } from '../types';
import { passwordChecks } from '../utils/password-checks';
import { registerToastOf } from '../utils/register-toast';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRetryCountdown } from './use-retry-countdown';

export function useRegisterForm() {
  const { locale, messages } = useI18n();
  const { disarm } = useLeaveGuard();
  const countdown = useRetryCountdown();
  const errorToast = useErrorToast();
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const mutation = useMutation({ mutationFn: postRegister });
  const form = useForm<RegisterFormInput, unknown, RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      passwordConfirmation: '',
      acceptTerms: false,
    },
    reValidateMode: 'onSubmit',
  });
  const { errors } = form.formState;
  const { register: texts } = messages.auth;
  const checks = passwordChecks(useWatch({ control: form.control, name: 'password' }));

  const isSessionNotEstablished =
    mutation.data?.ok === false && mutation.data.kind === 'session_not_established';
  useEffect(() => {
    if (isSessionNotEstablished) messageRef.current?.focus();
  }, [isSessionNotEstablished]);

  /** Editing a field removes its error; it is checked again on the next submit only (AC-2). */
  const register: UseFormRegister<RegisterFormInput> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  async function handleValid(values: RegisterValues) {
    const outcome = await mutation.mutateAsync({ ...values, locale });
    if (outcome.ok) {
      hasSucceeded.current = true;
      // A new document: nothing the tab kept for the previous session stays (D-08-21).
      disarm();
      window.location.replace(`/${locale}/welcome`);
      return;
    }
    if (outcome.kind === 'session_not_established') return;

    if (outcome.kind === 'field_errors') {
      REGISTER_FIELDS.filter((field) => outcome.fieldErrors[field]).forEach((field, index) => {
        form.setError(
          field,
          { type: 'server', message: outcome.fieldErrors[field]?.[0] },
          { shouldFocus: index === 0 },
        );
      });
      return;
    }

    if (outcome.kind === 'rate_limited' && outcome.seconds !== null) {
      countdown.start(outcome.seconds);
    }
    form.setFocus('fullName');
    await nextMacrotask(); // react-hook-form focuses in a timeout; the toast comes after it (AC-6)
    const content = registerToastOf(outcome, messages);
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
    if (isLoading) return texts.submitting;
    if (isWaiting) return formatMessage(texts.submitWaiting, { seconds: countdown.remaining });
    return texts.submit;
  }

  const textOf = (error?: FieldError) =>
    error?.message ? errorText(messages, error.message) : undefined;

  return {
    register,
    fieldErrors: {
      fullName: textOf(errors.fullName),
      email: textOf(errors.email),
      password: textOf(errors.password),
      passwordConfirmation: textOf(errors.passwordConfirmation),
      acceptTerms: textOf(errors.acceptTerms),
    },
    isEmailTaken: errors.email?.message === 'email_already_registered',
    passwordChecks: checks,
    isLoading,
    isWaiting,
    submitLabel: submitLabel(),
    submitName: isWaiting ? texts.submit : undefined,
    isSessionNotEstablished,
    messageRef,
    onSubmit,
  };
}
