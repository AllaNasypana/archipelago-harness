'use client';

import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useSessionRecovery } from '../../hooks/use-session-recovery';
import { GoogleSignIn } from '../google-sign-in';
import { GoogleSignInAlert } from '../google-sign-in-alert';
import { SignInForm } from '../sign-in-form';

export type SessionRecoveryProps = {
  query: Promise<Record<string, string | string[] | undefined>>;
};

export function SessionRecovery({ query }: SessionRecoveryProps) {
  const { messages } = useI18n();
  const { sessionExpired } = messages.auth;
  const { reason, returnTo, isFormOpen, openForm } = useSessionRecovery(query);

  return (
    <>
      <p className="page-subtitle text-center">{sessionExpired[reason]}</p>
      <GoogleSignInAlert query={query} />
      <GoogleSignIn from="session-expired" reason={reason} returnTo={returnTo}>
        {isFormOpen ? (
          <SignInForm recovery={{ returnTo }} />
        ) : (
          <Button className="w-full" onClick={openForm}>
            {sessionExpired.logInWithEmail}
          </Button>
        )}
      </GoogleSignIn>
    </>
  );
}
