import { Suspense, type ReactElement } from 'react';
import { GoalContributions } from './goal-contributions';
import { GoalContributionsGate } from './goal-contributions-gate';
import { GoalContributionsSkeleton } from './goal-contributions-skeleton';

describe('GoalContributions (US-04-11-web AC-5, pattern 06)', () => {
  it('is Suspense with the skeleton fallback around the gate, which gets the same params (AC-5)', () => {
    const params = Promise.resolve({ locale: 'en', id: 'g-1' });

    const element = GoalContributions({ params }) as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown }>;
    }>;

    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(GoalContributionsSkeleton);
    expect(element.props.children.type).toBe(GoalContributionsGate);
    expect(element.props.children.props.params).toBe(params);
  });
});
