import { parseUpdateProjectBody } from './parse-update-project-body';

const valid = { name: 'Health', priority: 'P1', description: 'Notes', version: 3 };

describe('parseUpdateProjectBody', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-2)', (_name, json) => {
    expect(parseUpdateProjectBody(json)).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });

  it('accepts a valid body and rebuilds it from the four known keys (AC-3)', () => {
    expect(parseUpdateProjectBody(valid)).toEqual({ ok: true, data: valid });
  });

  it('drops workspaceId, status, id and every other unknown key (AC-3)', () => {
    const result = parseUpdateProjectBody({
      ...valid,
      workspaceId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
      status: 'archived',
      id: 'x',
    });

    expect(result.ok).toBe(true);
    expect(Object.keys((result as { data: object }).data).sort()).toEqual([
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
  ])('stores a %s description as null (AC-3)', (_name, description) => {
    expect(parseUpdateProjectBody({ ...valid, description })).toEqual({
      ok: true,
      data: { ...valid, description: null },
    });
  });

  it('normalizes the name like the form (AC-2)', () => {
    expect(parseUpdateProjectBody({ ...valid, name: '  Health   Plan ' })).toMatchObject({
      ok: true,
      data: { name: 'Health Plan' },
    });
  });

  it('reports the first code of each failing form field (AC-2)', () => {
    expect(
      parseUpdateProjectBody({
        name: 'A',
        priority: 'P4',
        description: 'a'.repeat(1001),
        version: 3,
      }),
    ).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: { name: ['min_length'], priority: ['is_in'], description: ['max_length'] },
      },
    });
  });

  it.each([
    ['missing', undefined],
    ['zero', 0],
    ['a fraction', 1.5],
    ['a string', '3'],
    ['null', null],
    ['over the bound', 2147483648],
  ])('answers validation_failed without fieldErrors for a version that is %s (AC-6)', (_n, v) => {
    expect(parseUpdateProjectBody({ ...valid, version: v })).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });
});
