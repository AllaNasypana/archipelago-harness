'use client';

import { ArrowRight, Calendar } from 'lucide-react';
import { GuardedLink } from '@/components/ui/guarded-link';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useGoalContributions } from '../hooks/use-goal-contributions';
import { ContributionListError } from './contribution-list-error';
import { GoalContributionsFrame } from './goal-contributions-frame';
import { GoalContributionTable } from './goal-contribution-table';
import { GoalContributionsSkeleton } from './goal-contributions-skeleton';

/** The Contributions section of Goal Details in the state its reads are in. */
export function GoalContributionsView({ goalId, today }: { goalId: string; today: string | null }) {
  const { locale, messages } = useI18n();
  const { totalTime, viewAll } = messages.contributions.goalSection;
  const details = messages.goals.details;
  const state = useGoalContributions(goalId, today);

  if (state.view === 'loading') return <GoalContributionsSkeleton />;

  return (
    <GoalContributionsFrame title={details.contributionsTitle}>
      {state.view === 'error' ? <ContributionListError inline retry={state.retry} /> : null}
      {state.view === 'empty' ? (
        <StateBlock
          inline
          icon={Calendar}
          tone="bg-muted text-muted-foreground"
          title={details.contributionsEmptyTitle}
          text={details.contributionsEmptyText}
        />
      ) : null}
      {state.view === 'populated' ? (
        <>
          <p className="text-sm text-muted-foreground">
            {totalTime}{' '}
            <span className="numeric font-medium text-foreground">{state.totalText}</span> ·{' '}
            {state.countText}
          </p>
          {state.entries.length > 0 ? (
            <GoalContributionTable locale={locale} entries={state.entries} />
          ) : null}
          <p className="text-sm">
            <GuardedLink href={state.href} className="link inline-flex items-center gap-1">
              {viewAll}
              <ArrowRight aria-hidden="true" className="size-4" />
            </GuardedLink>
          </p>
        </>
      ) : null}
    </GoalContributionsFrame>
  );
}
