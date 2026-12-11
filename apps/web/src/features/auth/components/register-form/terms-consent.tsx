'use client';

import { useId, type ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { NewTabLink } from '../new-tab-link';

type TermsConsentProps = ComponentProps<'input'> & { error?: string };

export function TermsConsent({ error, ...checkbox }: TermsConsentProps) {
  const { locale, messages } = useI18n();
  const { register: texts } = messages.auth;
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2">
        <input
          {...checkbox}
          id={id}
          type="checkbox"
          className="focus-ring mt-0.5 size-4 shrink-0 rounded-sm accent-primary"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <label htmlFor={id} className="text-sm">
          {texts.consentBefore}{' '}
          <NewTabLink href={`/${locale}/terms`}>{texts.consentTerms}</NewTabLink>{' '}
          {texts.consentBetween}{' '}
          <NewTabLink href={`/${locale}/privacy`}>{texts.consentPrivacy}</NewTabLink>.
        </label>
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
