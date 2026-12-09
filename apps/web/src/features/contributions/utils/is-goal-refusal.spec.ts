import { GOAL_REFUSAL_CODES } from '../constants';
import { isGoalRefusal } from './is-goal-refusal';

describe('isGoalRefusal', () => {
  it.each(GOAL_REFUSAL_CODES)('accepts %s', (code) => {
    expect(isGoalRefusal(code)).toBe(true);
  });

  it('rejects any other code', () => {
    expect(isGoalRefusal('duration_range')).toBe(false);
    expect(isGoalRefusal('')).toBe(false);
  });
});
