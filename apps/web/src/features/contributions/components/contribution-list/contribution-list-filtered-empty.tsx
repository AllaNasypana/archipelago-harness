import { CalendarX, SearchX } from 'lucide-react';
import { ClearFiltersLink } from '@/components/ui/clear-filters-link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import { contributionListHref } from '../../utils/contribution-filters';

type ContributionListFilteredEmptyProps = {
  locale: Locale;
  kind: 'filtered' | 'invalidRange';
};

/** No rows because of the filters: none match, or the URL holds a From later than To (C5). Clear filters returns to the current week. */
export function ContributionListFilteredEmpty({
  locale,
  kind,
}: ContributionListFilteredEmptyProps) {
  const { emptyFiltered, invalidRange, filters } = getMessages(locale).contributions.list;
  const text = kind === 'invalidRange' ? invalidRange : emptyFiltered;

  return (
    <StateBlock
      icon={kind === 'invalidRange' ? CalendarX : SearchX}
      tone="bg-muted text-muted-foreground"
      title={text.title}
      text={text.text}
      action={
        <ClearFiltersLink
          href={contributionListHref(locale, {})}
          variant="outline"
          focusControl="from"
        >
          {filters.clear}
        </ClearFiltersLink>
      }
    />
  );
}
