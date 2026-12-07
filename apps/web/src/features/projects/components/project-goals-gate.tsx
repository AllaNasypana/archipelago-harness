import type { ReactElement } from 'react';
import { GoalListError, GoalTable, requireGoals } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import { ProjectGoalsEmpty } from './project-goals-empty';
import { ProjectGoalsSection } from './project-goals-section';

type ProjectGoalsGateProps = { locale: Locale; projectId: string; isArchived: boolean };

/** Reads every Goal of the Project, archived ones included, on the server. */
export async function ProjectGoalsGate({
  locale,
  projectId,
  isArchived,
}: ProjectGoalsGateProps): Promise<ReactElement> {
  const goals = await requireGoals(locale, { view: 'all', projectId });
  const section = { locale, projectId, canCreate: !isArchived };

  if (goals?.length === 0) {
    return (
      <ProjectGoalsSection {...section} layout="block">
        <ProjectGoalsEmpty locale={locale} projectId={projectId} isArchived={isArchived} />
      </ProjectGoalsSection>
    );
  }

  return (
    <ProjectGoalsSection {...section} layout="table">
      {goals ? (
        <GoalTable locale={locale} goals={goals} inProject showArchivedBadge />
      ) : (
        <GoalListError inline />
      )}
    </ProjectGoalsSection>
  );
}
