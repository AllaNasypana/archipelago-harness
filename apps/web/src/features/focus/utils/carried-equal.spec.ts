import { planGoal } from '@/test/fixtures/weekly-plan';
import type { CarriedPlan } from '../types';
import { carriedEqual } from './carried-equal';

const BASE: CarriedPlan = {
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 60 }),
  ],
};
const withGoal = (index: number, patch: Parameters<typeof planGoal>[0]): CarriedPlan => ({
  ...BASE,
  goals: BASE.goals.map((goal, at) => (at === index ? { ...goal, ...patch } : goal)),
});
const copy = (): CarriedPlan => ({ ...BASE, goals: BASE.goals.map((goal) => ({ ...goal })) });

describe('carriedEqual (US-06-09-web AC-2)', () => {
  it('is equal for the same plan read twice, and for another weekEnd of the same weekStart', () => {
    expect(carriedEqual(BASE, copy())).toBe(true);
    expect(carriedEqual(BASE, { ...copy(), weekEnd: '2026-11-23' })).toBe(true);
  });

  it.each([
    ['another version', { ...BASE, version: 3 }],
    ['another weekStart', { ...BASE, weekStart: '2026-11-09' }],
    ['a Goal removed', { ...BASE, goals: BASE.goals.slice(0, 1) }],
    ['a Goal added', { ...BASE, goals: [...BASE.goals, planGoal({ goalId: 'goal-3' })] }],
    ['the order changed', { ...BASE, goals: [...BASE.goals].reverse() }],
    ['another Goal id', withGoal(0, { goalId: 'goal-9' })],
    ['a renamed Goal', withGoal(1, { name: 'Read more books' })],
    ['a renamed Project', withGoal(1, { project: { name: 'Reading', archived: false } })],
    ['another Planned Attention', withGoal(0, { plannedAttention: 41 })],
    ['a Goal now completed', withGoal(1, { completed: true })],
    ['a Goal now archived', withGoal(1, { archived: true })],
    ['a Project now archived', withGoal(1, { project: { name: 'Learning', archived: true } })],
  ])('is not equal for %s', (_name, other) => {
    expect(carriedEqual(BASE, other)).toBe(false);
    expect(carriedEqual(other, BASE)).toBe(false);
  });

  it('compares two plans without Goals', () => {
    expect(carriedEqual({ ...BASE, goals: [] }, { ...BASE, goals: [] })).toBe(true);
  });
});
