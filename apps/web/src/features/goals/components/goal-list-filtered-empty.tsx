import { Target } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import { GoalClearFiltersLink } from './goal-clear-filters-link';

type GoalListFilteredEmptyProps = {
  locale: Locale;
  kind: 'archived' | 'filtered';
  clearHref: string | null;
};

/** An empty list caused by the archive view or the filters, not by a Workspace without Goals. */
export function GoalListFilteredEmpty({ locale, kind, clearHref }: GoalListFilteredEmptyProps) {
  const { list } = getMessages(locale).goals;
  const text = kind === 'archived' ? list.emptyArchived : list.emptyFiltered;

  return (
    <StateBlock
      icon={Target}
      tone="bg-primary-soft text-primary"
      title={text.title}
      text={text.text}
      action={
        clearHref ? (
          <GoalClearFiltersLink href={clearHref} variant="outline">
            {list.filters.clear}
          </GoalClearFiltersLink>
        ) : undefined
      }
    />
  );
}
