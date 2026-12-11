'use client';

import Link from 'next/link';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useI18n } from '@/features/i18n';
import { useRegisterForm } from '../../hooks/use-register-form';
import { PasswordChecklist } from '../password-checklist';
import { RegistrationIncomplete } from './registration-incomplete';
import { TermsConsent } from './terms-consent';

export function RegisterForm() {
  const { locale, messages } = useI18n();
  const { register: texts } = messages.auth;
  const checklistId = useId();
  const {
    register,
    fieldErrors,
    isEmailTaken,
    passwordChecks,
    isLoading,
    isWaiting,
    submitLabel,
    submitName,
    isSessionNotEstablished,
    messageRef,
    onSubmit,
  } = useRegisterForm();

  // Registered in tab order here: react-hook-form focuses the first failing field in registration
  // order, and the `Field` render props below would otherwise register after the consent.
  const fields = {
    fullName: register('fullName'),
    email: register('email'),
    password: register('password'),
    passwordConfirmation: register('passwordConfirmation'),
    acceptTerms: register('acceptTerms'),
  };

  if (isSessionNotEstablished) return <RegistrationIncomplete messageRef={messageRef} />;

  const emailError = isEmailTaken ? (
    <>
      {fieldErrors.email}{' '}
      <Link href={`/${locale}/login`} className="link">
        {texts.signIn}
      </Link>
    </>
  ) : (
    fieldErrors.email
  );

  return (
    <div className="flex flex-col gap-4">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field required label={texts.fullName} error={fieldErrors.fullName}>
          {(control) => <Input {...control} {...fields.fullName} autoComplete="name" />}
        </Field>
        <Field required label={texts.email} error={emailError}>
          {(control) => (
            <Input
              {...control}
              {...fields.email}
              type="text"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </Field>
        <Field
          required
          label={texts.password}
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
        <TermsConsent {...fields.acceptTerms} error={fieldErrors.acceptTerms} />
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
      <p className="flex flex-wrap justify-center gap-1 text-sm text-muted-foreground">
        {texts.haveAccount}
        <Link href={`/${locale}/login`} className="link">
          {texts.signIn}
        </Link>
      </p>
    </div>
  );
}
