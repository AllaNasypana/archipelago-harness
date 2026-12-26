import { activeGoalIdsOf, plannedGoalIdsOf } from './goal-progress.js';

describe('plannedGoalIdsOf (US-08-03-api)', () => {
  it('lists the Current Plan in its order, then the Goals only in the Original in its order, each once (AC-3)', () => {
    const current = ['c', 'a', 'b'];
    const original = ['e', 'b', 'd', 'a'];

    expect(plannedGoalIdsOf(current, original)).toEqual([
      'c',
      'a',
      'b',
      'e',
      'd',
    ]);
  });
});

describe('activeGoalIdsOf (US-08-03-api)', () => {
  it('keeps the order of the Goals with time, then adds the Event-only Goals by ID, each once (AC-4)', () => {
    expect(activeGoalIdsOf(['m', 'b'], ['z', 'b', 'c', 'a'])).toEqual([
      'm',
      'b',
      'a',
      'c',
      'z',
    ]);
  });
});
