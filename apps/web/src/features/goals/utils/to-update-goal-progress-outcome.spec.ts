import { toUpdateGoalProgressOutcome } from './to-update-goal-progress-outcome';

describe('toUpdateGoalProgressOutcome (US-05-06-web AC-6, C4)', () => {
  it.each([
    ['progress', { progress: ['progress_range'] }],
    ['note', { note: ['max_length'] }],
    ['both fields', { progress: ['progress_range'], note: ['control_characters', 'max_length'] }],
  ])('maps validation_failed with the field errors of %s to field_errors', (_name, fieldErrors) => {
    expect(toUpdateGoalProgressOutcome({ code: 'validation_failed', fieldErrors })).toEqual({
      kind: 'field_errors',
      fieldErrors,
    });
  });

  it('drops a field that is not progress or note when one of them is also there', () => {
    expect(
      toUpdateGoalProgressOutcome({
        code: 'validation_failed',
        fieldErrors: { progress: ['progress_range'], version: ['min'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { progress: ['progress_range'] } });
  });

  it.each([
    ['stale_write', 'stale'],
    ['goal_completed', 'locked'],
    ['goal_archived', 'locked'],
    ['project_archived', 'locked'],
  ])('maps %s to %s (US-05-03-web AC-1, AC-3)', (code, kind) => {
    expect(toUpdateGoalProgressOutcome({ code })).toEqual({ kind });
  });

  it.each([
    ['only another field', { code: 'validation_failed', fieldErrors: { version: ['min'] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['non-array codes', { code: 'validation_failed', fieldErrors: { progress: 'x' } }],
    ['non-string codes', { code: 'validation_failed', fieldErrors: { note: [1] } }],
    ['fieldErrors as an array', { code: 'validation_failed', fieldErrors: [['x']] }],
    ['an unknown code with field errors', { code: 'whatever', fieldErrors: { note: ['x'] } }],
    ['goal_progress_unchanged', { code: 'goal_progress_unchanged' }],
    ['week_finalized', { code: 'week_finalized' }],
    ['a bare string stale_write', 'stale_write'],
    ['unexpected', { code: 'unexpected' }],
    ['an object without a code', {}],
    ['null', null],
    ['a string', 'validation_failed'],
    ['an array', [{ code: 'validation_failed' }]],
    ['undefined', undefined],
  ])('maps %s to unexpected', (_name, body) => {
    expect(toUpdateGoalProgressOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});
