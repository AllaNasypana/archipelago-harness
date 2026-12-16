import type { ConfirmPlanBody } from '../types';
import { goalRefusalsOf } from './goal-refusals-of';

const sent: ConfirmPlanBody = {
  version: 0,
  goals: [
    { goalId: 'goal-a', plannedAttention: 40 },
    { goalId: 'goal-b', plannedAttention: 30 },
    { goalId: 'goal-c', plannedAttention: 20 },
  ],
};
const answer = (fieldErrors: unknown) => ({ code: 'goal_archived', fieldErrors });

describe('goalRefusalsOf (US-06-04-web AC-4, D-06-14)', () => {
  it.each([
    ['project_archived', 'project-archived'],
    ['goal_archived', 'archived'],
    ['goal_completed', 'completed'],
  ])('reads the code %s as the state %s of the sent Goal at its index (AC-4)', (code, state) => {
    expect(goalRefusalsOf(answer({ 'goals.1.goalId': [code] }), sent)).toEqual([
      { goalId: 'goal-b', state },
    ]);
  });

  it('reads every refused Goal, each by its own index (AC-4)', () => {
    const json = answer({
      'goals.0.goalId': ['goal_completed'],
      'goals.2.goalId': ['project_archived'],
    });

    expect(goalRefusalsOf(json, sent)).toEqual([
      { goalId: 'goal-a', state: 'completed' },
      { goalId: 'goal-c', state: 'project-archived' },
    ]);
  });

  it.each([
    ['an index past the sent Goals', answer({ 'goals.3.goalId': ['goal_archived'] })],
    ['an unknown code', answer({ 'goals.0.goalId': ['goal_deleted'] })],
    [
      'one unknown code beside a known one',
      answer({
        'goals.0.goalId': ['goal_archived'],
        'goals.1.goalId': ['nope'],
      }),
    ],
    ['no fieldErrors', { code: 'goal_archived' }],
    ['empty fieldErrors', answer({})],
    ['a JSON null', null],
    ['a non-object body', 'goal_archived'],
  ])('returns null for %s (AC-4)', (_name, json) => {
    expect(goalRefusalsOf(json, sent)).toBeNull();
  });
});
