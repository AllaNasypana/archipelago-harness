import type { PlanRow } from '../types';
import { isOpeningGoalOnly } from './is-opening-goal-only';

const row = (goalId: string, plannedAttention = ''): PlanRow => ({
  goalId,
  name: `Goal ${goalId}`,
  projectName: 'Project',
  plannedAttention,
  refusal: null,
});

describe('isOpeningGoalOnly (US-06-15-web AC-4)', () => {
  it.each([
    ['the opening Goal with an empty field', [row('g-1')], true],
    ['a number in the field', [row('g-1', '40')], false],
    ['a zero in the field', [row('g-1', '0')], false],
    ['another Goal with an empty field', [row('g-2')], false],
    ['two rows, the opening Goal first', [row('g-1'), row('g-2')], false],
    ['two rows, the opening Goal last', [row('g-2'), row('g-1')], false],
    ['no rows, the opening row removed', [], false],
  ])('is %s: %s (AC-4)', (_name, rows, expected) => {
    expect(isOpeningGoalOnly(rows, 'g-1')).toBe(expected);
  });
});
