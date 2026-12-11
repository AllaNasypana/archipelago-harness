'use client';

import type { ReactNode } from 'react';
import { LoadMore } from '@/components/ui/load-more';
import { useI18n, type Locale } from '@/features/i18n';
import { useContributionList } from '../../hooks/use-contribution-list';
import { ContributionListError } from '../contribution-list-error';
import { ContributionListFilteredEmpty } from './contribution-list-filtered-empty';
import { ContributionTable } from './contribution-table';
import { ContributionTableFallback } from '../contribution-table-fallback';

/** The rows of the Contributions of the URL's filters with Load More, and the states before them; `empty` is the block shown when there are none. */
export function ContributionList({ locale, empty }: { locale: Locale; empty: ReactNode }) {
  const { messages } = useI18n();
  const { view, contributions, isDimmed, hasFilters, isRangeInvalid, loadMore, retry, rootRef } =
    useContributionList();

  if (isRangeInvalid) return <ContributionListFilteredEmpty locale={locale} kind="invalidRange" />;
  if (view === 'loading') return <ContributionTableFallback />;
  if (view === 'error') return <ContributionListError retry={retry} />;
  if (view === 'none') {
    return hasFilters ? <ContributionListFilteredEmpty locale={locale} kind="filtered" /> : empty;
  }
  return (
    <div ref={rootRef}>
      <ContributionTable locale={locale} contributions={contributions} busy={isDimmed} />
      {loadMore ? (
        <LoadMore {...loadMore} failed={messages.contributions.list.loadMore.failed} />
      ) : null}
    </div>
  );
}
