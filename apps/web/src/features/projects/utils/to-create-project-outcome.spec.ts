import { toCreateProjectOutcome } from './to-create-project-outcome';

describe('toCreateProjectOutcome', () => {
  it('maps project_name_taken with its fieldErrors.name by code (AC-4)', () => {
    expect(
      toCreateProjectOutcome({
        code: 'project_name_taken',
        fieldErrors: { name: ['project_name_taken'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { name: ['project_name_taken'] } });
  });

  it('maps validation_failed with the three known fields (AC-4)', () => {
    const fieldErrors = {
      name: ['min_length'],
      priority: ['is_in'],
      description: ['max_length'],
    };

    expect(toCreateProjectOutcome({ code: 'validation_failed', fieldErrors })).toEqual({
      kind: 'field_errors',
      fieldErrors,
    });
  });

  it('drops unknown field names and keeps the known ones (AC-4)', () => {
    expect(
      toCreateProjectOutcome({
        code: 'validation_failed',
        fieldErrors: { name: ['min_length'], workspaceId: ['x'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { name: ['min_length'] } });
  });

  it.each([
    ['only unknown fields', { code: 'validation_failed', fieldErrors: { workspaceId: ['x'] } }],
    ['codes that are not an array', { code: 'validation_failed', fieldErrors: { name: 'x' } }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { name: [1] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['fieldErrors that is not an object', { code: 'validation_failed', fieldErrors: ['x'] }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['a 409 without fieldErrors', { code: 'project_name_taken' }],
    ['an unknown code', { code: 'whatever', fieldErrors: { name: ['x'] } }],
    ['no code', { fieldErrors: { name: ['x'] } }],
  ])('maps %s to unexpected (AC-4, AC-5)', (_name, body) => {
    expect(toCreateProjectOutcome(body)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['null', null],
    ['a string', 'x'],
    ['an array', []],
    ['undefined', undefined],
  ])('maps a %s body to unexpected (AC-5)', (_name, body) => {
    expect(toCreateProjectOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});
