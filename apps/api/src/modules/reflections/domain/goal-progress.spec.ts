import { reviewedGoalIdsOf } from './goal-progress.js';

describe('reviewedGoalIdsOf (US-08-14-api)', () => {
  it('lists the planned Goals, then those with time, then those with only an Event by ID, each once (AC-1, AC-5)', () => {
    const goals = {
      planned: ['c', 'a'],
      withTime: ['f', 'a', 'b'],
      withEvent: ['z', 'b', 'e', 'c', 'd'],
    };

    expect(reviewedGoalIdsOf(goals)).toEqual([
      'c',
      'a',
      'f',
      'b',
      'd',
      'e',
      'z',
    ]);
  });

  it('keeps the order of the Goals with time without a plan, then adds the Event-only Goals by ID (AC-3, AC-5)', () => {
    const goals = {
      planned: [],
      withTime: ['m', 'b'],
      withEvent: ['z', 'b', 'c', 'a'],
    };

    expect(reviewedGoalIdsOf(goals)).toEqual(['m', 'b', 'a', 'c', 'z']);
  });
});
