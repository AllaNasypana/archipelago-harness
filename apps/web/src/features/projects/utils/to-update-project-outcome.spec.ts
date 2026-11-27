import { toUpdateProjectOutcome } from './to-update-project-outcome';

describe('toUpdateProjectOutcome', () => {
  it('maps stale_write to stale by its code (AC-4)', () => {
    expect(toUpdateProjectOutcome({ code: 'stale_write' })).toEqual({ kind: 'stale' });
  });

  it('maps project_archived to archived by its code (AC-5)', () => {
    expect(toUpdateProjectOutcome({ code: 'project_archived' })).toEqual({ kind: 'archived' });
  });

  it('maps project_name_taken with its fieldErrors.name (AC-2)', () => {
    expect(
      toUpdateProjectOutcome({
        code: 'project_name_taken',
        fieldErrors: { name: ['project_name_taken'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { name: ['project_name_taken'] } });
  });

  it('maps validation_failed with the three form fields and drops others (AC-2)', () => {
    expect(
      toUpdateProjectOutcome({
        code: 'validation_failed',
        fieldErrors: {
          name: ['min_length'],
          priority: ['is_in'],
          description: ['max_length'],
          version: ['min'],
        },
      }),
    ).toEqual({
      kind: 'field_errors',
      fieldErrors: { name: ['min_length'], priority: ['is_in'], description: ['max_length'] },
    });
  });

  it.each([
    ['only a version error', { code: 'validation_failed', fieldErrors: { version: ['min'] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { name: [1] } }],
    ['a 409 name taken without fieldErrors', { code: 'project_name_taken' }],
    ['an unknown code', { code: 'whatever', fieldErrors: { name: ['x'] } }],
    ['no code', { fieldErrors: { name: ['x'] } }],
    ['a code that only resembles stale', { code: 'stale' }],
  ])('maps %s to unexpected (AC-6)', (_name, body) => {
    expect(toUpdateProjectOutcome(body)).toEqual({ kind: 'unexpected' });
  });

  it.each([null, 'x', [], undefined])('maps the body %j to unexpected (AC-6)', (body) => {
    expect(toUpdateProjectOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});
