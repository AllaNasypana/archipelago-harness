'use client';

import { ArrowLeft, Mail } from 'lucide-react';
import Link from 'next/link';
import { formatMessage, useI18n } from '@/features/i18n';
import { useForgotPassword } from '../../hooks/use-forgot-password';
import { CheckInbox } from './check-inbox';
import { ForgotPasswordForm } from './forgot-password-form';

export function ForgotPassword() {
  const { locale, messages } = useI18n();
  const { forgotPassword } = messages.auth;
  const { email, isSent, headingRef, handleSent, handleChangeEmail } = useForgotPassword();

  return (
    <>
      <div className="text-center">
        <div className="status-icon bg-primary-soft text-primary">
          <Mail aria-hidden="true" className="size-8" />
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="page-title">
          {isSent ? forgotPassword.inbox.heading : forgotPassword.heading}
        </h1>
        <p className="page-subtitle break-words">
          {isSent ? formatMessage(forgotPassword.inbox.text, { email }) : forgotPassword.subtitle}
        </p>
      </div>
      {isSent ? (
        <CheckInbox email={email} onChangeEmail={handleChangeEmail} />
      ) : (
        <ForgotPasswordForm initialEmail={email} onSent={handleSent} />
      )}
      <Link
        href={`/${locale}/login`}
        className="link inline-flex items-center justify-center gap-1 text-sm"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {forgotPassword.backToLogin}
      </Link>
    </>
  );
}
