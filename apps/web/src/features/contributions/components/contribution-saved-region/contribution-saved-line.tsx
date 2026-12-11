'use client';

import { CircleCheck, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n, type Locale } from '@/features/i18n';
import type { Today } from '@/lib/api/get-today';
import { useContributionSavedLine } from '../../hooks/use-contribution-saved-line';

/** Says where the entry just added went when the list does not show it (CON-AC-11); never a toast. */
export function ContributionSavedLine({
  locale,
  currentWeek,
}: {
  locale: Locale;
  currentWeek: Today | null;
}): ReactElement | null {
  const { messages } = useI18n();
  const line = useContributionSavedLine(locale, currentWeek);
  if (!line) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-success bg-success-soft px-3 py-2 text-sm">
      <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success" />
      <p className="min-w-0 flex-1">
        {line.text}
        {line.href ? (
          <>
            {' '}
            <Link href={line.href} scroll={false} className="link" onClick={line.handleShowWeek}>
              {messages.contributions.list.saved.showWeek}
            </Link>
          </>
        ) : null}
      </p>
      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        className="text-muted-foreground"
        onClick={line.handleClose}
      >
        <X aria-hidden="true" className="size-4" />
        <span className="sr-only">{messages.contributions.form.close}</span>
      </Button>
    </div>
  );
}
