import { parseUpdateGoalBody } from './parse-update-goal-body';

const valid = {
  name: 'Health',
  priority: 'P1',
  description: 'Notes',
  deadline: '2026-06-15',
  version: 3,
};

describe('parseUpdateGoalBody', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-2)', (_name, json) => {
    expect(parseUpdateGoalBody(json)).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });

  it('accepts a valid body and rebuilds it from the five known keys (AC-2)', () => {
    expect(parseUpdateGoalBody(valid)).toEqual({ ok: true, data: valid });
  });

  it('drops projectId, status, progress, workspaceId and every other unknown key (AC-1)', () => {
    const result = parseUpdateGoalBody({
      ...valid,
      projectId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
      status: 'completed',
      progress: 50,
      workspaceId: 'w-1',
    });

    expect(result.ok).toBe(true);
    expect(Object.keys((result as { data: object }).data).sort()).toEqual([
      'deadline',
      'description',
      'name',
      'priority',
      'version',
    ]);
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', '  \n '],
  ])('stores a %s description as null (AC-2)', (_name, description) => {
    expect(parseUpdateGoalBody({ ...valid, description })).toEqual({
      ok: true,
      data: { ...valid, description: null },
    });
  });

  it.each([
    ['absent', undefined],
    ['null', null],
  ])('stores a %s deadline as null (AC-2)', (_name, deadline) => {
    expect(parseUpdateGoalBody({ ...valid, deadline })).toEqual({
      ok: true,
      data: { ...valid, deadline: null },
    });
  });

  it('normalizes the name like the form (AC-2)', () => {
    expect(parseUpdateGoalBody({ ...valid, name: '  Health   Plan ' })).toMatchObject({
      ok: true,
      data: { name: 'Health Plan' },
    });
  });

  it('reports the first code of each failing form field (AC-2)', () => {
    expect(
      parseUpdateGoalBody({
        name: 'A',
        priority: 'P4',
        description: 'a'.repeat(1001),
        deadline: '2026-02-30',
        version: 3,
      }),
    ).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: {
          name: ['min_length'],
          priority: ['is_in'],
          description: ['max_length'],
          deadline: ['calendar_date'],
        },
      },
    });
  });

  it('rejects an empty-text deadline: the request carries null, never "" (AC-2)', () => {
    expect(parseUpdateGoalBody({ ...valid, deadline: '' })).toEqual({
      ok: false,
      error: { code: 'validation_failed', fieldErrors: { deadline: ['calendar_date'] } },
    });
  });

  it.each([
    ['missing', undefined],
    ['zero', 0],
    ['a fraction', 1.5],
    ['a string', '3'],
    ['null', null],
    ['over the bound', 2147483648],
  ])('answers validation_failed without fieldErrors for a version that is %s (AC-2)', (_n, v) => {
    expect(parseUpdateGoalBody({ ...valid, version: v })).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });
});
