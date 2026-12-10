import { savedOutsideReason } from './saved-outside-reason';

const WEEK = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const OTHER_PROJECT = '1a8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const OTHER_GOAL = '8d9e6679-7425-40de-944b-e07fc1f90ae7';
const entry = (date: string, goalId = GOAL, projectId = PROJECT) => ({ date, goalId, projectId });

describe('savedOutsideReason with no dates in the URL: the api week (AC-1, AC-2, CF-06)', () => {
  it.each([
    ['inside', '2026-12-09', null],
    ['the Monday', '2026-12-07', null],
    ['the Sunday', '2026-12-13', null],
    ['the day before the Monday', '2026-12-06', 'dates'],
    ['the day after the Sunday', '2026-12-14', 'dates'],
    ['an earlier week', '2026-11-30', 'dates'],
  ])('a date on %s gives %s (AC-1, AC-2)', (_name, date, expected) => {
    expect(savedOutsideReason(entry(date), {}, WEEK)).toBe(expected);
  });
});

describe('savedOutsideReason with dates in the URL (AC-1, AC-2, D-04-04)', () => {
  const both = { from: '2026-12-01', to: '2026-12-05' };

  it.each([
    ['inside', '2026-12-03', null],
    ['equal to from', '2026-12-01', null],
    ['equal to to', '2026-12-05', null],
    ['before from', '2026-11-30', 'dates'],
    ['after to', '2026-12-06', 'dates'],
    ['inside the current week but outside the pair', '2026-12-09', 'dates'],
  ])('from and to: a date %s gives %s (AC-1, AC-2)', (_name, date, expected) => {
    expect(savedOutsideReason(entry(date), both, WEEK)).toBe(expected);
  });

  it.each([
    ['equal to from', '2026-12-01', null],
    ['long after from', '2027-03-01', null],
    ['before from', '2026-11-30', 'dates'],
  ])(
    'a lone from leaves the other side open: a date %s gives %s (AC-1, D-04-04)',
    (_n, date, expected) => {
      expect(savedOutsideReason(entry(date), { from: '2026-12-01' }, WEEK)).toBe(expected);
    },
  );

  it.each([
    ['equal to to', '2026-12-05', null],
    ['long before to', '2025-01-01', null],
    ['after to', '2026-12-06', 'dates'],
  ])(
    'a lone to leaves the other side open: a date %s gives %s (AC-1, D-04-04)',
    (_n, date, expected) => {
      expect(savedOutsideReason(entry(date), { to: '2026-12-05' }, WEEK)).toBe(expected);
    },
  );

  it.each(['2026-12-05', '2026-12-08', '2026-12-10', '2026-12-12'])(
    'a reversed pair counts every date as outside the dates, here %s (AC-1, D-04-02)',
    (date) => {
      expect(savedOutsideReason(entry(date), { from: '2026-12-10', to: '2026-12-05' }, WEEK)).toBe(
        'dates',
      );
    },
  );
});

describe('savedOutsideReason with Project and Goal filters (AC-1, AC-2)', () => {
  it('is inside when the date and the set filters match (AC-2)', () => {
    expect(
      savedOutsideReason(entry('2026-12-09'), { projectId: PROJECT, goalId: GOAL }, WEEK),
    ).toBeNull();
  });

  it('is outside the filters for another Project (AC-1)', () => {
    expect(savedOutsideReason(entry('2026-12-09'), { projectId: OTHER_PROJECT }, WEEK)).toBe(
      'filters',
    );
  });

  it('is outside the filters for another Goal (AC-1)', () => {
    expect(savedOutsideReason(entry('2026-12-09'), { goalId: OTHER_GOAL }, WEEK)).toBe('filters');
  });

  it('checks only the filters that are set (AC-2)', () => {
    expect(savedOutsideReason(entry('2026-12-09'), { projectId: PROJECT }, WEEK)).toBeNull();
    expect(savedOutsideReason(entry('2026-12-09'), { goalId: GOAL }, WEEK)).toBeNull();
  });

  it('is outside the filters when a Goal matches but the Project of a disagreeing pair does not (AC-1, D-04-06)', () => {
    expect(
      savedOutsideReason(entry('2026-12-09'), { projectId: OTHER_PROJECT, goalId: GOAL }, WEEK),
    ).toBe('filters');
  });

  it('compares the IDs in lower case (AC-2, ADR-005)', () => {
    expect(
      savedOutsideReason(
        entry('2026-12-09', GOAL.toUpperCase(), PROJECT.toUpperCase()),
        { projectId: PROJECT, goalId: GOAL },
        WEEK,
      ),
    ).toBeNull();
  });

  it('puts the dates before the filters when both differ (AC-1)', () => {
    expect(
      savedOutsideReason(
        entry('2026-12-20'),
        { projectId: OTHER_PROJECT, goalId: OTHER_GOAL },
        WEEK,
      ),
    ).toBe('dates');
  });

  it('applies the filters inside the dates of the URL (AC-1)', () => {
    expect(
      savedOutsideReason(
        entry('2026-12-03'),
        { from: '2026-12-01', to: '2026-12-05', goalId: OTHER_GOAL },
        WEEK,
      ),
    ).toBe('filters');
  });
});
