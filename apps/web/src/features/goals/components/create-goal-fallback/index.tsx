'use client';

import { PageHeader } from '@/components/ui/page-header';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

/**
 * The header and the form card while the Projects load; the header is inside Suspense because its
 * back link depends on the read.
 */
export function CreateGoalFallback() {
  const { locale, messages } = useI18n();
  const { create: text } = messages.goals;

  return (
    <>
      <PageHeader
        backHref={`/${locale}/goals`}
        backLabel={messages.appShell.nav.goals}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <div className={cn('card form-card', 'flex flex-col gap-6')} aria-busy="true">
        <span className="skeleton h-10 w-full" />
        <span className="skeleton h-10 w-full" />
        <span className="skeleton h-16 w-full" />
        <span className="skeleton h-24 w-full" />
        <span className="skeleton h-10 w-full sm:w-56" />
        <p role="status" className="sr-only">
          {messages.common.loading}
        </p>
      </div>
    </>
  );
}
