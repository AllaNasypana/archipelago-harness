import { planGoal } from '@/test/fixtures/weekly-plan';
import { carriedRowsOf } from './carried-rows-of';

describe('carriedRowsOf (US-06-09-web AC-1, AC-2)', () => {
  it('keeps the source order and turns each value into its text (AC-1)', () => {
    const rows = carriedRowsOf([
      planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
      planGoal({
        goalId: 'goal-1',
        plannedAttention: 60,
        project: { name: 'Learning', archived: false },
      }),
    ]);

    expect(rows).toEqual([
      {
        goalId: 'goal-2',
        name: 'Ship the app',
        projectName: 'Learning',
        plannedAttention: '40',
        refusal: null,
      },
      {
        goalId: 'goal-1',
        name: 'Read books',
        projectName: 'Learning',
        plannedAttention: '60',
        refusal: null,
      },
    ]);
  });

  it.each([
    ['completed', { completed: true }, 'completed'],
    ['archived', { archived: true }, 'archived'],
    [
      'of an archived Project',
      { project: { name: 'Learning', archived: true } },
      'project-archived',
    ],
    [
      'archived and completed (the first state wins)',
      { archived: true, completed: true },
      'archived',
    ],
    ['active', {}, null],
  ] as const)('sets the refusal of a Goal that is %s (AC-2)', (_name, patch, refusal) => {
    expect(carriedRowsOf([planGoal(patch)])[0]?.refusal).toBe(refusal);
  });

  it('never marks a row retained (AC-2)', () => {
    const rows = carriedRowsOf([planGoal({ completed: true }), planGoal({ goalId: 'goal-2' })]);

    expect(rows.every((row) => !('retained' in row) || row.retained === undefined)).toBe(true);
  });

  it('answers no rows for no Goals (AC-1)', () => {
    expect(carriedRowsOf([])).toEqual([]);
  });
});
