'use client';

import { useI18n } from '@/features/i18n';
import { NewTabLink } from '../new-tab-link';

export function GoogleConsent() {
  const { locale, messages } = useI18n();
  const { google, register } = messages.auth;

  return (
    <p className="w-full text-center text-sm text-muted-foreground">
      {google.consentBefore}{' '}
      <NewTabLink href={`/${locale}/terms`}>{register.consentTerms}</NewTabLink>{' '}
      {register.consentBetween}{' '}
      <NewTabLink href={`/${locale}/privacy`}>{register.consentPrivacy}</NewTabLink>.
    </p>
  );
}
