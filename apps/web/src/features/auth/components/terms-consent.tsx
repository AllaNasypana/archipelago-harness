'use client';

import Link from 'next/link';
import { useId, type ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';

type NewTabLinkProps = { href: string; children: string };

type TermsConsentProps = ComponentProps<'input'> & { error?: string };

function NewTabLink({ href, children }: NewTabLinkProps) {
  const { messages } = useI18n();

  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" className="link">
      {children}
      <span className="sr-only"> {messages.auth.register.opensInNewTab}</span>
    </Link>
  );
}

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
