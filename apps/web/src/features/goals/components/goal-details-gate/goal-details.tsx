import type { ReactNode } from 'react';
import { DescriptionText } from '@/components/ui/description-text';
import { DetailRow } from '@/components/ui/detail-row';
import { PageHeader } from '@/components/ui/page-header';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { GoalStatusBadge } from '@/components/ui/goal-status-badge';
import { GuardedLink } from '@/components/ui/guarded-link';
import { formatCalendarDate, getMessages, type Locale } from '@/features/i18n';
import type { GoalRead } from '@/lib/api/get-goal';
import {
  canCompleteGoal,
  canReopenGoal,
  canUpdateGoalProgress,
  isGoalEditable,
} from '../../utils/goal-view-state';
import { GoalBanner } from './goal-banner';
import { GoalEditLink } from './goal-edit-link';
import { GoalOverdueBadge } from './goal-overdue-badge';
import { GoalProgress } from './goal-progress';
import { GoalProgressHistory } from './goal-progress-history';
import { GoalStateActions } from './goal-state-actions';
import { UpdateProgressDialog } from './update-progress-dialog';
import { UpdateProgressTrigger } from './update-progress-trigger';

type GoalDetailsProps = { locale: Locale; goal: GoalRead; contributions: ReactNode };

export function GoalDetails({ locale, goal, contributions }: GoalDetailsProps) {
  const messages = getMessages(locale);
  const text = messages.goals.details;
  const priority = messages.priorityOptions[goal.priority];
  const archivedBadge = <span className="badge badge-neutral">{text.archived}</span>;

  return (
    <>
      <PageHeader
        backHref={`/${locale}/goals`}
        backLabel={messages.appShell.nav.goals}
        title={goal.name}
        actions={
          <div className="flex flex-wrap gap-2 empty:hidden">
            <GoalStateActions
              id={goal.id}
              name={goal.name}
              archived={goal.archived}
              projectArchived={goal.project.archived}
              archivedWithProject={goal.archivedWithProject}
              progress={goal.progress}
              canComplete={canCompleteGoal(goal)}
              canReopen={canReopenGoal(goal)}
            >
              {isGoalEditable(goal) ? <GoalEditLink locale={locale} id={goal.id} /> : null}
            </GoalStateActions>
          </div>
        }
      >
        <PriorityBadge priority={goal.priority} />
        <GoalStatusBadge status={goal.status} />
        {goal.archived ? archivedBadge : null}
      </PageHeader>
      <GoalBanner locale={locale} goal={goal} />
      <section aria-labelledby="details-title" className="card p-6">
        <h2 id="details-title" className="section-title">
          {text.detailsTitle}
        </h2>
        <dl className="mt-4 flex flex-col gap-4">
          <DetailRow label={text.project}>
            <div className="inline-row">
              <GuardedLink
                href={`/${locale}/projects/${goal.project.id}`}
                className="link wrap-anywhere"
              >
                {goal.project.name}
              </GuardedLink>
              {goal.project.archived ? (
                <span className="badge badge-neutral">{text.projectArchived}</span>
              ) : null}
            </div>
          </DetailRow>
          <DetailRow label={text.description}>
            <DescriptionText text={goal.description} emptyText={text.noDescription} />
          </DetailRow>
          <DetailRow label={text.priority}>{`${priority.label} · ${priority.hint}`}</DetailRow>
          <DetailRow label={text.status}>
            <div className="inline-row">
              <GoalStatusBadge status={goal.status} />
              {goal.archived ? archivedBadge : null}
            </div>
          </DetailRow>
          <DetailRow label={text.deadline}>
            {goal.deadline === null ? (
              <span className="text-muted-foreground">{text.noDeadline}</span>
            ) : (
              <div className="inline-row">
                {formatCalendarDate(locale, goal.deadline)}
                {goal.overdue ? <GoalOverdueBadge label={text.overdue} /> : null}
              </div>
            )}
          </DetailRow>
        </dl>
      </section>
      <UpdateProgressDialog
        goal={{
          id: goal.id,
          name: goal.name,
          projectName: goal.project.name,
          progress: goal.progress,
          version: goal.version,
          canUpdate: canUpdateGoalProgress(goal),
        }}
      >
        <GoalProgress
          locale={locale}
          goal={goal}
          action={canUpdateGoalProgress(goal) ? <UpdateProgressTrigger /> : undefined}
        />
        <GoalProgressHistory
          key={goal.id}
          goalId={goal.id}
          emptyAction={
            canUpdateGoalProgress(goal) ? <UpdateProgressTrigger isEmptyHistory /> : undefined
          }
        />
      </UpdateProgressDialog>
      {contributions}
    </>
  );
}
