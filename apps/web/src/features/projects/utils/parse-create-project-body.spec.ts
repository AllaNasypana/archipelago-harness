import { parseCreateProjectBody } from './parse-create-project-body';

const valid = { name: 'Health', priority: 'P1', description: 'Notes' };

describe('parseCreateProjectBody', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-6)', (_name, json) => {
    expect(parseCreateProjectBody(json)).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });

  it('accepts a valid body and rebuilds it from the three known keys (AC-6)', () => {
    expect(parseCreateProjectBody(valid)).toEqual({
      ok: true,
      data: { name: 'Health', priority: 'P1', description: 'Notes' },
    });
  });

  it('drops workspaceId and every other unknown key (AC-6)', () => {
    const result = parseCreateProjectBody({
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
    ]);
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', '  \n '],
  ])('stores a %s description as null (AC-6)', (_name, description) => {
    const result = parseCreateProjectBody({ name: 'Health', priority: 'P2', description });

    expect(result).toEqual({
      ok: true,
      data: { name: 'Health', priority: 'P2', description: null },
    });
  });

  it('normalizes the name like the form (AC-6)', () => {
    expect(parseCreateProjectBody({ ...valid, name: '  Health   Plan ' })).toMatchObject({
      ok: true,
      data: { name: 'Health Plan' },
    });
  });

  it('reports the first code of each failing field (AC-6)', () => {
    expect(
      parseCreateProjectBody({ name: 'A', priority: 'P4', description: 'a'.repeat(1001) }),
    ).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: { name: ['min_length'], priority: ['is_in'], description: ['max_length'] },
      },
    });
  });

  it('reports a missing priority as is_in and a missing name as a name error (AC-6)', () => {
    const result = parseCreateProjectBody({});

    expect(result.ok).toBe(false);
    const fieldErrors = (result as { error: { fieldErrors: Record<string, string[]> } }).error
      .fieldErrors;
    expect(fieldErrors.priority).toEqual(['is_in']);
    expect(Object.keys(fieldErrors)).toContain('name');
    expect(Object.keys(fieldErrors)).not.toContain('description');
  });

  it('reports a control character in the name (AC-6)', () => {
    expect(parseCreateProjectBody({ ...valid, name: 'Al\u0000' })).toEqual({
      ok: false,
      error: { code: 'validation_failed', fieldErrors: { name: ['control_characters'] } },
    });
  });
});
