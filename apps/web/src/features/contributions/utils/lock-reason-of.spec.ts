import { lockReasonOf } from './lock-reason-of';

const row = (
  weekFinalized: boolean,
  goalArchived: boolean,
  projectArchived: boolean,
  completed: boolean,
) => ({
  weekFinalized,
  goal: { archived: goalArchived, completed },
  project: { archived: projectArchived },
});

describe('lockReasonOf (US-05-17-web AC-5, D-05-16, C1)', () => {
  it('is goal_completed when Completed is the only restriction (AC-5)', () => {
    expect(lockReasonOf(row(false, false, false, true))).toBe('goal_completed');
  });

  it.each([
    ['finalized', row(true, false, false, true)],
    ['its Goal archived', row(false, true, false, true)],
    ['its Project archived', row(false, false, true, true)],
    ['both archived', row(false, true, true, true)],
  ])('is other when the row is Completed and also %s (AC-5)', (_name, input) => {
    expect(lockReasonOf(input)).toBe('other');
  });

  it.each([
    ['finalized', row(true, false, false, false)],
    ['Goal archived', row(false, true, false, false)],
    ['an open row', row(false, false, false, false)],
  ])('is other for %s without Completed (AC-5)', (_name, input) => {
    expect(lockReasonOf(input)).toBe('other');
  });
});
