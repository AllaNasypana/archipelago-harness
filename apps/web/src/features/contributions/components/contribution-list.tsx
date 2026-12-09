'use client';

import { LoadMore } from '@/components/ui/load-more';
import { useI18n, type Locale } from '@/features/i18n';
import { useContributionList } from '../hooks/use-contribution-list';
import { ContributionListEmpty } from './contribution-list-empty';
import { ContributionListError } from './contribution-list-error';
import { ContributionTable } from './contribution-table';
import { ContributionTableFallback } from './contribution-table-fallback';

/** The rows of the current week's Contributions with Load More, and the states before them. */
export function ContributionList({ locale }: { locale: Locale }) {
  const { messages } = useI18n();
  const { view, contributions, loadMore, retry, rootRef } = useContributionList();

  if (view === 'loading') return <ContributionTableFallback />;
  if (view === 'error') return <ContributionListError retry={retry} />;
  if (view === 'none') return <ContributionListEmpty locale={locale} />;
  return (
    <div ref={rootRef}>
      <ContributionTable locale={locale} contributions={contributions} />
      {loadMore ? (
        <LoadMore {...loadMore} failed={messages.contributions.list.loadMore.failed} />
      ) : null}
    </div>
  );
}
