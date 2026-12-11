'use client';

import { CircleAlert, CircleCheck, CircleCheckBig, CircleX, Clock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { useVerifyEmail } from '../../hooks/use-verify-email';
import type { VerifyEmailView, VerifyViewer } from '../../types';

export type VerifyEmailProps = {
  query: Promise<Record<string, string | string[] | undefined>>;
  viewer: VerifyViewer;
};

const VIEWS = {
  ready: { Icon: Mail, tone: 'bg-primary-soft text-primary', messageKey: 'ready' },
  verified: { Icon: CircleCheck, tone: 'bg-success-soft text-success', messageKey: 'verified' },
  already_verified: {
    Icon: CircleCheckBig,
    tone: 'bg-success-soft text-success',
    messageKey: 'alreadyVerified',
  },
  expired: { Icon: Clock, tone: 'bg-warning-soft text-warning', messageKey: 'expired' },
  invalid: { Icon: CircleX, tone: 'bg-muted text-destructive', messageKey: 'invalid' },
  server_error: {
    Icon: CircleAlert,
    tone: 'bg-muted text-destructive',
    messageKey: 'serverError',
  },
} as const satisfies Record<VerifyEmailView, { Icon: unknown; tone: string; messageKey: string }>;

const ACTION_LINKS = {
  continue: ['dashboard', 'continueToApp'],
  login: ['login', 'goToLogin'],
  account: ['account', 'goToAccount'],
} as const;

export function VerifyEmail({ query, viewer }: VerifyEmailProps) {
  const { locale, messages } = useI18n();
  const { verifyEmail: text } = messages.auth;
  const { view, action, isPending, headingRef, handleVerify } = useVerifyEmail(query, viewer);
  const { Icon, tone, messageKey } = VIEWS[view];

  return (
    <>
      <div className="text-center">
        <div className={cn('status-icon', tone)}>
          <Icon className="size-8" aria-hidden />
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="page-title">
          {text[messageKey].heading}
        </h1>
        <p className="page-subtitle">{text[messageKey].text}</p>
      </div>
      {action === 'verify' || action === 'retry' ? (
        <Button className="w-full" isLoading={isPending} onClick={handleVerify}>
          {isPending ? text.verifying : action === 'verify' ? text.verify : text.tryAgain}
        </Button>
      ) : (
        <ButtonLink className="w-full" href={`/${locale}/${ACTION_LINKS[action][0]}`}>
          {text[ACTION_LINKS[action][1]]}
        </ButtonLink>
      )}
    </>
  );
}
