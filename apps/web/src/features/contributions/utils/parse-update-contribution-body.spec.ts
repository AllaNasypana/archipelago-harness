import { parseUpdateContributionBody } from './parse-update-contribution-body';

const valid = { date: '2026-12-10', durationMinutes: 90, note: 'Ran', version: 4 };
const errorOf = (result: ReturnType<typeof parseUpdateContributionBody>) =>
  (result as { error: { code: string; fieldErrors?: Record<string, string[]> } }).error;

describe('parseUpdateContributionBody (US-04-07-web AC-3, AC-4)', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
  ])('returns validation_failed with no fieldErrors for %s (AC-4)', (_name, json) => {
    expect(parseUpdateContributionBody(json)).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });

  it('rebuilds a valid body from the four known keys and drops every other key (AC-3)', () => {
    const result = parseUpdateContributionBody({
      ...valid,
      goalId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
      requestId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60',
      workspaceId: 'w-1',
    });

    expect(result).toEqual({ ok: true, data: valid });
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', ' \n '],
  ])('stores a %s Note as null (AC-3)', (_name, note) => {
    expect(parseUpdateContributionBody({ ...valid, note })).toMatchObject({
      ok: true,
      data: { note: null },
    });
  });

  it('reports the first form code of each failing field under its field (AC-4)', () => {
    const result = parseUpdateContributionBody({
      date: '2026-13-01',
      durationMinutes: 0,
      note: 'a'.repeat(501),
      version: 4,
    });

    expect(errorOf(result)).toEqual({
      code: 'validation_failed',
      fieldErrors: {
        date: ['calendar_date'],
        durationMinutes: ['duration_range'],
        note: ['max_length'],
      },
    });
  });

  it.each([
    ['a missing version', { ...valid, version: undefined }],
    ['version 0', { ...valid, version: 0 }],
    ['a text version', { ...valid, version: '1' }],
    ['version above the integer range', { ...valid, version: 2147483648 }],
  ])('reports %s as validation_failed without fieldErrors (AC-3)', (_name, json) => {
    expect(errorOf(parseUpdateContributionBody(json))).toEqual({ code: 'validation_failed' });
  });
});
