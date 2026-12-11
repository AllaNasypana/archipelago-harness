import { Plus } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';
import { requireGoalListFilters } from '../../utils/require-goal-list-filters';
import { requireNoGoalsYet } from '../../utils/require-no-goals-yet';

type GoalListCreateActionProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Create Goal for the header; "No goals yet" carries its own Create instead (D-03-24). */
export async function GoalListCreateAction({
  locale,
  searchParams,
}: GoalListCreateActionProps): Promise<ReactElement | null> {
  const { filters } = await requireGoalListFilters(locale, searchParams);
  if ((await requireNoGoalsYet(locale, filters)) === true) return null;

  return (
    <ButtonLink href={`/${locale}/goals/create`} className="w-full sm:w-auto">
      <Plus aria-hidden="true" className="size-4" />
      {getMessages(locale).goals.list.create}
    </ButtonLink>
  );
}
