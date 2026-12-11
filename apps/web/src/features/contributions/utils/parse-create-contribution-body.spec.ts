import { parseCreateContributionBody } from './parse-create-contribution-body';

const GOAL_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const REQUEST_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const valid = {
  goalId: GOAL_ID,
  date: '2026-12-10',
  durationMinutes: 90,
  note: 'Ran',
  requestId: REQUEST_ID,
};
const errorOf = (result: ReturnType<typeof parseCreateContributionBody>) =>
  (result as { error: { code: string; fieldErrors?: Record<string, string[]> } }).error;

describe('parseCreateContributionBody (AC-2, AC-4)', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-4)', (_name, json) => {
    expect(parseCreateContributionBody(json)).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });

  it('rebuilds a valid body from the five known keys and drops every other key (AC-2)', () => {
    const result = parseCreateContributionBody({ ...valid, workspaceId: GOAL_ID, hours: '1' });

    expect(result).toEqual({ ok: true, data: valid });
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', ' \n '],
  ])('stores a %s Note as null (AC-2)', (_name, note) => {
    expect(parseCreateContributionBody({ ...valid, note })).toMatchObject({
      ok: true,
      data: { note: null },
    });
  });

  it('reports the first form code of each failing field (AC-2)', () => {
    const result = parseCreateContributionBody({
      goalId: 'x',
      date: '2026-13-01',
      durationMinutes: 0,
      note: 'a'.repeat(501),
      requestId: REQUEST_ID,
    });

    expect(errorOf(result)).toEqual({
      code: 'validation_failed',
      fieldErrors: {
        goalId: ['goal_required'],
        date: ['calendar_date'],
        durationMinutes: ['duration_range'],
        note: ['max_length'],
      },
    });
  });

  it('reports a bad requestId without any fieldErrors (AC-4)', () => {
    expect(errorOf(parseCreateContributionBody({ ...valid, requestId: 'nope' }))).toEqual({
      code: 'validation_failed',
    });
    expect(errorOf(parseCreateContributionBody({ ...valid, requestId: undefined }))).toEqual({
      code: 'validation_failed',
    });
  });
});
