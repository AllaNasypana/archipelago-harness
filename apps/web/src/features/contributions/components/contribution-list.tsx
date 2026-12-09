'use client';

import type { ReactNode } from 'react';
import { LoadMore } from '@/components/ui/load-more';
import { useI18n, type Locale } from '@/features/i18n';
import { useContributionList } from '../hooks/use-contribution-list';
import { ContributionListError } from './contribution-list-error';
import { ContributionTable } from './contribution-table';
import { ContributionTableFallback } from './contribution-table-fallback';

/** The rows of the current week's Contributions with Load More, and the states before them; `empty` is the block shown when there are none. */
export function ContributionList({ locale, empty }: { locale: Locale; empty: ReactNode }) {
  const { messages } = useI18n();
  const { view, contributions, loadMore, retry, rootRef } = useContributionList();

  if (view === 'loading') return <ContributionTableFallback />;
  if (view === 'error') return <ContributionListError retry={retry} />;
  if (view === 'none') return empty;
  return (
    <div ref={rootRef}>
      <ContributionTable locale={locale} contributions={contributions} />
      {loadMore ? (
        <LoadMore {...loadMore} failed={messages.contributions.list.loadMore.failed} />
      ) : null}
    </div>
  );
}
