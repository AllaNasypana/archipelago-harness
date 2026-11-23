'use client';

import { Mail, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useUnverifiedBanner } from '../hooks/use-unverified-banner';

export function UnverifiedBanner() {
  const { messages } = useI18n();
  const { isDismissed, dismiss, buttonRef, titleId } = useUnverifiedBanner();
  const { title, text, dismiss: dismissLabel } = messages.auth.unverifiedBanner;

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
