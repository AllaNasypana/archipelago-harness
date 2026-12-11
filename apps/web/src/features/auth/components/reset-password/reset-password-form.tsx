'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { useI18n } from '@/features/i18n';
import { useResetPasswordForm } from '../../hooks/use-reset-password-form';
import type { ConfirmPasswordResetLinkFailure } from '../../types';
import { PasswordChecklist } from '../password-checklist';

type ResetPasswordFormProps = {
  token: string;
  onLinkFailure: (kind: ConfirmPasswordResetLinkFailure) => void;
};

export function ResetPasswordForm({ token, onLinkFailure }: ResetPasswordFormProps) {
  const { messages } = useI18n();
  const { resetPassword: texts } = messages.auth;
  const checklistId = useId();
  const { register, fieldErrors, passwordChecks, isLoading, onSubmit } = useResetPasswordForm({
    token,
    onLinkFailure,
  });

  // Registered in tab order here: react-hook-form focuses the first failing field in
  // registration order.
  const fields = {
    password: register('password'),
    passwordConfirmation: register('passwordConfirmation'),
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field
        required
        label={texts.newPassword}
        error={fieldErrors.password}
        describedBy={checklistId}
      >
        {(control) => (
          <PasswordInput {...control} {...fields.password} autoComplete="new-password" />
        )}
      </Field>
      <Field required label={texts.confirmPassword} error={fieldErrors.passwordConfirmation}>
        {(control) => (
          <PasswordInput
            {...control}
            {...fields.passwordConfirmation}
            autoComplete="new-password"
          />
        )}
      </Field>
      <PasswordChecklist id={checklistId} checks={passwordChecks} />
      <Button type="submit" className="w-full" isLoading={isLoading}>
        {isLoading ? texts.submitting : texts.submit}
      </Button>
    </form>
  );
}
