import { Suspense, type ReactElement } from 'react';
import { GoalAddContribution } from './goal-add-contribution';
import { GoalContributions } from './goal-contributions';
import { GoalContributionsGate } from './goal-contributions-gate';
import { GoalContributionsSkeleton } from './goal-contributions-skeleton';

describe('GoalContributions (US-04-12-web AC-3, pattern 06)', () => {
  it('is the owner around Suspense with the skeleton fallback and the gate, which gets the same params (AC-3)', () => {
    const params = Promise.resolve({ locale: 'en', id: 'g-1' });

    const element = GoalContributions({ params }) as ReactElement<{
      children: ReactElement<{
        fallback: ReactElement;
        children: ReactElement<{ params: unknown }>;
      }>;
    }>;

    expect(element.type).toBe(GoalAddContribution);
    const suspense = element.props.children;
    expect(suspense.type).toBe(Suspense);
    expect(suspense.props.fallback.type).toBe(GoalContributionsSkeleton);
    expect(suspense.props.children.type).toBe(GoalContributionsGate);
    expect(suspense.props.children.props.params).toBe(params);
  });
});
