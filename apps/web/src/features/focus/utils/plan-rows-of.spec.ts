import { planGoal } from '@/test/fixtures/weekly-plan';
import { planRowsOf } from './plan-rows-of';

describe('planRowsOf (US-06-07-web AC-1, AC-4)', () => {
  it('keeps the order, writes the value as text and takes the Project name (AC-1)', () => {
    const rows = planRowsOf([
      planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
      planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
    ]);

    expect(rows).toEqual([
      {
        goalId: 'goal-2',
        name: 'Ship the app',
        projectName: 'Learning',
        plannedAttention: '40',
        refusal: null,
        retained: null,
      },
      {
        goalId: 'goal-1',
        name: 'Read books',
        projectName: 'Learning',
        plannedAttention: '60',
        refusal: null,
        retained: null,
      },
    ]);
  });

  it.each([
    ['a completed Goal', { completed: true }, 'completed'],
    ['an archived Goal', { archived: true }, 'archived'],
    [
      'a Goal of an archived Project',
      { project: { name: 'Old', archived: true } },
      'project-archived',
    ],
    ['an active Goal', {}, null],
  ] as const)('marks %s as retained %s and never as refused (AC-4)', (_name, patch, state) => {
    const [only] = planRowsOf([planGoal(patch)]);

    expect(only?.retained).toBe(state);
    expect(only?.refusal).toBeNull();
  });

  it('returns no row for no Goal (AC-1)', () => {
    expect(planRowsOf([])).toEqual([]);
  });
});
