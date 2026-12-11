'use client';

import { Mail, X } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useEmailVerifiedRefresh } from '../../hooks/use-email-verified-refresh';
import { useUnverifiedBanner } from '../../hooks/use-unverified-banner';

export function UnverifiedBanner() {
  const { locale, messages } = useI18n();
  useEmailVerifiedRefresh();
  const { isDismissed, dismiss, buttonRef, titleId } = useUnverifiedBanner();
  const { title, text, goToAccount, dismiss: dismissLabel } = messages.auth.unverifiedBanner;

  if (isDismissed) return null;

  return (
    <section
      aria-labelledby={titleId}
      className="mt-4 flex items-start gap-3 rounded-lg border border-border bg-primary-soft p-4"
    >
      <Mail aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="section-title">
          {title}
        </h2>
        <p className="mt-1 text-sm text-foreground">{text}</p>
        <Link href={`/${locale}/account`} className="link mt-2 inline-block text-sm">
          {goToAccount}
        </Link>
      </div>
      <Button
        ref={buttonRef}
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label={dismissLabel}
        onClick={dismiss}
      >
        <X aria-hidden="true" className="size-4" />
      </Button>
    </section>
  );
}
