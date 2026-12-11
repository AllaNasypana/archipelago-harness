'use client';

import { ErrorToast } from '@/components/ui/error-toast';
import { useI18n } from '@/features/i18n';
import { useGoogleSignInAlert } from '../../hooks/use-google-sign-in-alert';

export type GoogleSignInAlertProps = {
  query: Promise<Record<string, string | string[] | undefined>>;
};

export function GoogleSignInAlert({ query }: GoogleSignInAlertProps) {
  const { messages } = useI18n();
  const { kind, dismiss } = useGoogleSignInAlert(query);
  if (kind === null) return null;

  const { google, signIn } = messages.auth;
  return (
    <div role="alert">
      {kind === 'failed' ? (
        <ErrorToast
          tone="destructive"
          title={google.failed}
          className="w-full"
          onDismiss={dismiss}
        />
      ) : (
        <ErrorToast
          tone="warning"
          title={signIn.rateLimitedTitle}
          description={signIn.rateLimitedWaitUnknown}
          className="w-full"
          onDismiss={dismiss}
        />
      )}
    </div>
  );
}
