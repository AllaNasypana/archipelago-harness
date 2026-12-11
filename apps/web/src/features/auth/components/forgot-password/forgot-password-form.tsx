'use client';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/features/i18n';
import { useForgotPasswordForm } from '../../hooks/use-forgot-password-form';

type ForgotPasswordFormProps = { initialEmail: string; onSent: (email: string) => void };

export function ForgotPasswordForm({ initialEmail, onSent }: ForgotPasswordFormProps) {
  const { messages } = useI18n();
  const { forgotPassword } = messages.auth;
  const { register, fieldError, isLoading, isWaiting, submitLabel, submitName, onSubmit } =
    useForgotPasswordForm({ initialEmail, onSent });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field required label={forgotPassword.email} error={fieldError || undefined}>
        {(control) => (
          <Input
            {...control}
            {...register('email')}
            type="text"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>
      <Button
        type="submit"
        className="w-full"
        isLoading={isLoading}
        disabled={isWaiting}
        aria-label={submitName}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
