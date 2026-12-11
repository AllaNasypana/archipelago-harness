import { Plus, Target } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import { createGoalHref } from '../../utils/create-goal-href';

type ProjectGoalsEmptyProps = { locale: Locale; projectId: string; isArchived: boolean };

/** "No goals yet" inside the Goals section; an Active Project offers the first Create Goal. */
export function ProjectGoalsEmpty({
  locale,
  projectId,
  isArchived,
}: ProjectGoalsEmptyProps): ReactElement {
  const messages = getMessages(locale);
  const { details } = messages.projects;

  return (
    <StateBlock
      inline
      icon={Target}
      tone="bg-muted text-muted-foreground"
      title={details.goalsEmptyTitle}
      text={isArchived ? details.goalsEmptyArchivedText : details.goalsEmptyActiveText}
      action={
        isArchived ? undefined : (
          <ButtonLink href={createGoalHref(locale, projectId)}>
            <Plus aria-hidden="true" className="size-4" />
            {messages.goals.list.create}
          </ButtonLink>
        )
      }
    />
  );
}
