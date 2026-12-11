import { Plus } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { PROJECT_GOALS_TITLE_ID } from '@/features/goals';
import { getMessages, type Locale } from '@/features/i18n';
import { createGoalHref } from '../../utils/create-goal-href';

type ProjectGoalsSectionProps = {
  locale: Locale;
  projectId: string;
  canCreate: boolean;
  layout: 'table' | 'block';
  children: ReactNode;
};

/** The Goals card of Project Details: title, Create Goal of an Active Project, and the body. */
export function ProjectGoalsSection({
  locale,
  projectId,
  canCreate,
  layout,
  children,
}: ProjectGoalsSectionProps): ReactElement {
  const messages = getMessages(locale);
  const title = (
    <h2 id={PROJECT_GOALS_TITLE_ID} className="section-title">
      {messages.projects.details.goalsTitle}
    </h2>
  );

  if (layout === 'block') {
    return (
      <section aria-labelledby={PROJECT_GOALS_TITLE_ID} className="card p-6">
        {title}
        {children}
      </section>
    );
  }

  return (
    <section aria-labelledby={PROJECT_GOALS_TITLE_ID} className="card data-table-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-6 pb-4">
        {title}
        {canCreate ? (
          <ButtonLink href={createGoalHref(locale, projectId)} variant="outline">
            <Plus aria-hidden="true" className="size-4" />
            {messages.goals.list.create}
          </ButtonLink>
        ) : null}
      </div>
      {children}
    </section>
  );
}
