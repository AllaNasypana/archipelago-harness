import type { ConfirmPlanBody } from '../types';
import { planRefusalOf } from './plan-refusal-of';

const sent: ConfirmPlanBody = {
  version: 2,
  goals: [
    { goalId: 'goal-1', plannedAttention: 30 },
    { goalId: 'goal-2', plannedAttention: 20 },
  ],
};
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();

beforeEach(() => {
  redirectIfEnded.mockReset().mockReturnValue(false);
});

describe('planRefusalOf (US-06-07-web AC-5, AC-6)', () => {
  it('maps an accepted 401 to session_ended and hands redirectIfEnded the body (AC-6)', () => {
    redirectIfEnded.mockReturnValue(true);

    expect(planRefusalOf(401, { code: 'session_expired' }, sent, redirectIfEnded)).toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it('maps a 401 that redirectIfEnded does not accept to failed (AC-6)', () => {
    expect(planRefusalOf(401, { code: 'invalid_credentials' }, sent, redirectIfEnded)).toEqual({
      kind: 'failed',
    });
  });

  it.each([
    ['project_archived', 'project-archived'],
    ['goal_archived', 'archived'],
    ['goal_completed', 'completed'],
  ])('maps a 409 %s with fieldErrors to goals_refused by index (AC-6)', (code, state) => {
    const json = { code, fieldErrors: { 'goals.1.goalId': [code] } };

    expect(planRefusalOf(409, json, sent, redirectIfEnded)).toEqual({
      kind: 'goals_refused',
      goals: [{ goalId: 'goal-2', state }],
    });
  });

  it.each([
    ['without fieldErrors', { code: 'goal_archived' }],
    [
      'with an index past the sent Goals',
      { code: 'goal_archived', fieldErrors: { 'goals.2.goalId': ['goal_archived'] } },
    ],
  ])('maps a 409 Goal code %s to failed (AC-6)', (_name, json) => {
    expect(planRefusalOf(409, json, sent, redirectIfEnded)).toEqual({ kind: 'failed' });
  });

  it.each([
    [422, 'week_in_past'],
    [422, 'week_beyond_planning_range'],
    [409, 'week_finalized'],
  ])('maps a %i %s to week_refused with the reason (AC-6)', (status, code) => {
    expect(planRefusalOf(status, { code }, sent, redirectIfEnded)).toEqual({
      kind: 'week_refused',
      reason: code,
    });
  });

  it.each([
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 409 stale_write', 409, { code: 'stale_write' }],
    ['a body that is null', 500, null],
  ])('maps %s to failed (AC-6)', (_name, status, json) => {
    expect(planRefusalOf(status, json, sent, redirectIfEnded)).toEqual({ kind: 'failed' });
  });
});
