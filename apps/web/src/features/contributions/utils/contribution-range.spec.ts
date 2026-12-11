import { contributionRange } from './contribution-range';

const WEEK = { today: '2026-11-25', weekStart: '2026-11-23', weekEnd: '2026-11-29' };
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('contributionRange (US-04-06-web AC-1, AC-2, AC-3)', () => {
  it('is the api week when the URL has no date (AC-1)', () => {
    expect(contributionRange({}, WEEK)).toEqual({
      kind: 'week',
      from: '2026-11-23',
      to: '2026-11-29',
    });
  });

  it('is still the api week with a Project and a Goal filter only (AC-1, AC-2)', () => {
    expect(contributionRange({ projectId: ID, goalId: GOAL }, WEEK)).toEqual({
      kind: 'week',
      from: '2026-11-23',
      to: '2026-11-29',
    });
  });

  it('is "up to" for `to` alone, ignoring the week (AC-2)', () => {
    expect(contributionRange({ to: '2026-11-28' }, WEEK)).toEqual({
      kind: 'upTo',
      to: '2026-11-28',
    });
  });

  it('is "up to" for `to` with a Project and a Goal, as for `to` and the Goal (US-04-25-web AC-2)', () => {
    const upTo = { kind: 'upTo', to: '2026-11-28' };

    expect(contributionRange({ to: '2026-11-28', projectId: ID, goalId: GOAL }, WEEK)).toEqual(
      upTo,
    );
    expect(contributionRange({ to: '2026-11-28', goalId: GOAL }, WEEK)).toEqual(upTo);
  });

  it('is "from" for `from` alone, ignoring the week (AC-2)', () => {
    expect(contributionRange({ from: '2026-11-09' }, WEEK)).toEqual({
      kind: 'from',
      from: '2026-11-09',
    });
  });

  it('is the two dates when both are given (AC-2)', () => {
    expect(contributionRange({ from: '2026-11-09', to: '2026-11-28' }, WEEK)).toEqual({
      kind: 'between',
      from: '2026-11-09',
      to: '2026-11-28',
    });
  });

  it('is the one day when `from` equals `to` (AC-2)', () => {
    expect(contributionRange({ from: '2026-11-28', to: '2026-11-28' }, WEEK)).toEqual({
      kind: 'between',
      from: '2026-11-28',
      to: '2026-11-28',
    });
  });

  it('is null for a reversed pair (AC-3)', () => {
    expect(contributionRange({ from: '2026-11-28', to: '2026-11-09' }, WEEK)).toBeNull();
  });
});
