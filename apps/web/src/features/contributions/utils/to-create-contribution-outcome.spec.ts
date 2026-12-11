import { toCreateContributionOutcome } from './to-create-contribution-outcome';

describe('toCreateContributionOutcome (AC-4, ADR-008)', () => {
  it.each([
    ['date_in_future', 'date'],
    ['week_finalized', 'date'],
    ['goal_not_active_on_date', 'date'],
    ['project_archived', 'goalId'],
    ['goal_archived', 'goalId'],
    ['goal_completed', 'goalId'],
    ['goal_not_found', 'goalId'],
    ['forbidden', 'goalId'],
  ])('maps %s with its %s field error to field_errors by code (AC-4)', (code, field) => {
    expect(toCreateContributionOutcome({ code, fieldErrors: { [field]: [code] } })).toEqual({
      kind: 'field_errors',
      fieldErrors: { [field]: [code] },
    });
  });

  it('maps validation_failed with the four form fields (AC-4)', () => {
    const fieldErrors = {
      goalId: ['goal_required'],
      date: ['calendar_date'],
      durationMinutes: ['duration_range'],
      note: ['max_length'],
    };

    expect(toCreateContributionOutcome({ code: 'validation_failed', fieldErrors })).toEqual({
      kind: 'field_errors',
      fieldErrors,
    });
  });

  it('drops unknown fields and keeps the known ones (AC-4)', () => {
    expect(
      toCreateContributionOutcome({
        code: 'validation_failed',
        fieldErrors: { note: ['max_length'], workspaceId: ['x'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { note: ['max_length'] } });
  });

  it.each([
    [
      'only a requestId error',
      { code: 'validation_failed', fieldErrors: { requestId: ['is_uuid'] } },
    ],
    ['only unknown fields', { code: 'validation_failed', fieldErrors: { workspaceId: ['x'] } }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { note: [1] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['a week_finalized without fieldErrors', { code: 'week_finalized' }],
    ['an unknown code', { code: 'whatever', fieldErrors: { date: ['x'] } }],
    ['the unexpected code', { code: 'unexpected' }],
    ['no code', { fieldErrors: { date: ['x'] } }],
  ])('maps %s to unexpected (AC-4)', (_name, body) => {
    expect(toCreateContributionOutcome(body)).toEqual({ kind: 'unexpected' });
  });

  it.each([null, 'x', [], undefined])('maps the body %j to unexpected (AC-4)', (body) => {
    expect(toCreateContributionOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});
