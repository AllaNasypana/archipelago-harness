'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError, type UseFormRegister } from 'react-hook-form';
import { useI18n } from '@/features/i18n';
import { confirmPasswordResetSchema } from '../schemas/confirm-password-reset-schema';
import type {
  ConfirmPasswordResetBody,
  ConfirmPasswordResetLinkFailure,
  ConfirmPasswordResetOutcome,
  ConfirmPasswordResetValues,
} from '../types';
import { toConfirmPasswordResetFailure } from '../utils/confirm-password-reset-outcome';
import { passwordChecks } from '../utils/password-checks';
import { passwordUpdatedPath } from '../utils/password-updated-path';
import { errorText } from '../utils/sign-in-failure';
import { useErrorToast } from './use-error-toast';

const FIELDS = ['password', 'passwordConfirmation'] as const;

const nextMacrotask = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Returns failures as values, so `mutateAsync` never rejects; never logs, so nothing leaks. */
async function postConfirmPasswordReset(
  body: ConfirmPasswordResetBody,
): Promise<ConfirmPasswordResetOutcome> {
  try {
    const response = await fetch('/api/auth/password-reset/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 204) return { ok: true };
    const json: unknown = await response.json().catch(() => null);
    return { ok: false, ...toConfirmPasswordResetFailure(json) };
  } catch {
    return { ok: false, kind: 'unexpected' };
  }
}

export function useResetPasswordForm({
  token,
  onLinkFailure,
}: {
  token: string;
  onLinkFailure: (kind: ConfirmPasswordResetLinkFailure) => void;
}) {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const errorToast = useErrorToast();
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const mutation = useMutation({ mutationFn: postConfirmPasswordReset });
  const form = useForm<ConfirmPasswordResetValues>({
    resolver: zodResolver(confirmPasswordResetSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
    reValidateMode: 'onSubmit',
  });
  const { errors } = form.formState;
  const checks = passwordChecks(useWatch({ control: form.control, name: 'password' }));

  /** Editing a field removes its error; it is checked again on the next submit only (AC-1). */
  const register: UseFormRegister<ConfirmPasswordResetValues> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  async function handleValid(values: ConfirmPasswordResetValues) {
    const outcome = await mutation.mutateAsync({ token, ...values });
    if (outcome.ok) {
      hasSucceeded.current = true;
      router.replace(passwordUpdatedPath(locale));
      return;
    }
    if (outcome.kind === 'link_expired' || outcome.kind === 'link_invalid') {
      onLinkFailure(outcome.kind);
      return;
    }
    if (outcome.kind === 'field_errors') {
      FIELDS.filter((field) => outcome.fieldErrors[field]).forEach((field, index) => {
        form.setError(
          field,
          { type: 'server', message: outcome.fieldErrors[field]?.[0] },
          { shouldFocus: index === 0 },
        );
      });
      return;
    }
    form.setFocus('password');
    await nextMacrotask(); // react-hook-form focuses in a timeout; the toast comes after it
    errorToast.show({ tone: 'destructive', title: messages.errors.unexpected });
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSucceeded.current) return;
    isLocked.current = true;
    errorToast.clear();
    try {
      await form.handleSubmit(handleValid)();
    } finally {
      isLocked.current = false;
    }
  }

  const textOf = (error?: FieldError) =>
    error?.message ? errorText(messages, error.message) : undefined;

  return {
    register,
    fieldErrors: {
      password: textOf(errors.password),
      passwordConfirmation: textOf(errors.passwordConfirmation),
    },
    passwordChecks: checks,
    isLoading: form.formState.isSubmitting || mutation.data?.ok === true,
    onSubmit,
  };
}
