import type { GoalRead } from '@/lib/api/get-goal';
import { toGoalContributionForm } from './to-goal-contribution-form';

const GOAL: GoalRead = {
  id: 'g-1',
  name: 'Run',
  description: 'Private text',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: '2026-12-31',
  version: 3,
  overdue: false,
  archivedWithProject: false,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};

describe('toGoalContributionForm (US-04-12-web AC-1)', () => {
  it('keeps only the id, the name, the Project name and today (AC-1)', () => {
    expect(toGoalContributionForm(GOAL, '2026-12-10')).toEqual({
      today: '2026-12-10',
      goal: { id: 'g-1', name: 'Run', projectName: 'Health Plan' },
    });
  });

  it.each([
    ['an unreadable Goal', null, '2026-12-10'],
    ['an unreadable today', GOAL, null],
  ])('gives null for %s (AC-1)', (_name, goal, today) => {
    expect(toGoalContributionForm(goal, today)).toBeNull();
  });
});
