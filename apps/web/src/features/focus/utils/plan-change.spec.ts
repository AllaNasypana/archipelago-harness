import { planGoal } from '@/test/fixtures/weekly-plan';
import type { PlanRow } from '../types';
import { planChangeOf } from './plan-change';

const OPENED = [
  planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
  planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
];
const row = (goalId: string, plannedAttention: string): PlanRow => ({
  goalId,
  name: goalId,
  projectName: 'Project',
  plannedAttention,
  refusal: null,
});
const SAME = [row('goal-1', '60'), row('goal-2', '40')];

describe('planChangeOf (US-06-07-web AC-1, AC-2, AC-3)', () => {
  it('is unchanged for the same Goals, values and order (AC-1)', () => {
    expect(planChangeOf(OPENED, SAME)).toBe('unchanged');
  });

  it.each([
    ['a value changed', [row('goal-1', '50'), row('goal-2', '40')]],
    ['a Goal replaced', [row('goal-1', '60'), row('goal-3', '40')]],
    ['a Goal added', [...SAME, row('goal-3', '10')]],
    ['a Goal removed', [row('goal-1', '60')]],
    ['unparsable text in a row', [row('goal-1', '6x'), row('goal-2', '40')]],
    ['an emptied row', [row('goal-1', ''), row('goal-2', '40')]],
    ['the order and a value', [row('goal-2', '45'), row('goal-1', '60')]],
  ])('is substantive for %s (AC-2)', (_name, rows) => {
    expect(planChangeOf(OPENED, rows)).toBe('substantive');
  });

  it('is order_only when only the Goal sequence differs (AC-3)', () => {
    expect(planChangeOf(OPENED, [row('goal-2', '40'), row('goal-1', '60')])).toBe('order_only');
  });

  it('compares the parsed number, so a typed "060" is the same value (AC-1)', () => {
    expect(planChangeOf(OPENED, [row('goal-1', '060'), row('goal-2', '40')])).toBe('unchanged');
  });
});
