import { Plus } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';
import { requireGoals } from '../utils/require-goals';

type GoalListCreateActionProps = { locale: Locale };

/** Create Goal for the header; an empty list carries its own Create instead (AC-4). */
export async function GoalListCreateAction({
  locale,
}: GoalListCreateActionProps): Promise<ReactElement | null> {
  const goals = await requireGoals(locale);
  if (goals?.length === 0) return null;

  return (
    <ButtonLink href={`/${locale}/goals/create`} className="w-full sm:w-auto">
      <Plus aria-hidden="true" className="size-4" />
      {getMessages(locale).goals.list.create}
    </ButtonLink>
  );
}
