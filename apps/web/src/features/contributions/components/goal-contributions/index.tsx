import { Suspense, type ReactElement } from 'react';
import { GoalAddContribution } from './goal-add-contribution';
import { GoalContributionsGate } from './goal-contributions-gate';
import { GoalContributionsSkeleton } from './goal-contributions-skeleton';

/** The Contributions section of Goal Details, passed into it by the page as a slot (D-04-29). */
export function GoalContributions({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): ReactElement {
  return (
    <GoalAddContribution>
      <Suspense fallback={<GoalContributionsSkeleton />}>
        <GoalContributionsGate params={params} />
      </Suspense>
    </GoalAddContribution>
  );
}
