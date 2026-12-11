'use client';

import { ArrowLeft, Clock, KeyRound, Link2Off } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { useResetPassword } from '../../hooks/use-reset-password';
import type { ResetPasswordView } from '../../types';
import { ResetPasswordForm } from './reset-password-form';

export type ResetPasswordProps = {
  query: Promise<Record<string, string | string[] | undefined>>;
};

const VIEWS = {
  form: { Icon: KeyRound, tone: 'bg-primary-soft text-primary' },
  expired: { Icon: Clock, tone: 'bg-warning-soft text-warning' },
  invalid: { Icon: Link2Off, tone: 'bg-muted text-destructive' },
} as const satisfies Record<ResetPasswordView, { Icon: unknown; tone: string }>;

export function ResetPassword({ query }: ResetPasswordProps) {
  const { locale, messages } = useI18n();
  const { resetPassword: texts } = messages.auth;
  const { token, view, headingRef, handleLinkFailure } = useResetPassword(query);
  const { Icon, tone } = VIEWS[view];
  const copy = view === 'form' ? texts : texts[view];
  const subtitle = view === 'form' ? texts.subtitle : texts[view].text;

  return (
    <>
      <div className="text-center">
        <div className={cn('status-icon', tone)}>
          <Icon className="size-8" aria-hidden />
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="page-title">
          {copy.heading}
        </h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {view === 'form' && token !== undefined ? (
        <ResetPasswordForm token={token} onLinkFailure={handleLinkFailure} />
      ) : (
        <ButtonLink className="w-full" href={`/${locale}/forgot-password`}>
          {texts.requestNewLink}
        </ButtonLink>
      )}
      <Link
        href={`/${locale}/login`}
        className="link inline-flex items-center justify-center gap-1 text-sm"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {messages.auth.forgotPassword.backToLogin}
      </Link>
    </>
  );
}
