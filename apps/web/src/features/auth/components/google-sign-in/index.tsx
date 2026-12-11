'use client';

import type { ReactNode } from 'react';
import { useGoogleSignIn } from '../../hooks/use-google-sign-in';
import type { GoogleSignInOrigin } from '../../types';
import { GoogleButton } from './google-button';
import { GoogleConsent } from './google-consent';
import { OrDivider } from './or-divider';

export type GoogleSignInProps = GoogleSignInOrigin & { children: ReactNode };

/** The Google button above the email path; the fieldset disables that path while redirecting. */
export function GoogleSignIn({ children, ...origin }: GoogleSignInProps) {
  const { isRedirecting, start } = useGoogleSignIn(origin);

  return (
    <>
      <GoogleButton isRedirecting={isRedirecting} onStart={start} />
      {origin.from === 'register' ? <GoogleConsent /> : null}
      <OrDivider />
      <fieldset disabled={isRedirecting} className="m-0 min-w-0 border-0 p-0">
        {children}
      </fieldset>
    </>
  );
}
