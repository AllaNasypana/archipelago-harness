'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useI18n } from '@/features/i18n';
import { useSignInForm } from '../hooks/use-sign-in-form';
import { SignInAlert } from './sign-in-alert';

export function SignInForm() {
  const { locale, messages } = useI18n();
  const { signIn } = messages.auth;
  const { register, fieldErrors, isLoading, isWaiting, submitLabel, notice, onSubmit } =
    useSignInForm();

  return (
    <div className="flex flex-col gap-4">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field required label={signIn.email} error={fieldErrors.email || undefined}>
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
        <Field required label={signIn.password} error={fieldErrors.password || undefined}>
          {(control) => (
            <PasswordInput {...control} {...register('password')} autoComplete="current-password" />
          )}
        </Field>
        <SignInAlert notice={notice} />
        <Button type="submit" className="w-full" isLoading={isLoading} disabled={isWaiting}>
          {submitLabel}
        </Button>
      </form>
      <Link href={`/${locale}/forgot-password`} className="text-center text-sm text-primary">
        {signIn.forgotPassword}
      </Link>
      <p className="flex flex-wrap justify-center gap-1 text-sm text-muted-foreground">
        {signIn.noAccount}
        <Link href={`/${locale}/register`} className="text-primary">
          {signIn.createAccount}
        </Link>
      </p>
    </div>
  );
}
