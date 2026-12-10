import { toUpdateContributionOutcome } from './to-update-contribution-outcome';

describe('toUpdateContributionOutcome (US-04-07-web AC-4, ADR-008)', () => {
  it.each(['date_in_future', 'week_finalized', 'goal_not_active_on_date'])(
    'maps %s with its date field error to field_errors by code (AC-4)',
    (code) => {
      expect(toUpdateContributionOutcome({ code, fieldErrors: { date: [code] } })).toEqual({
        kind: 'field_errors',
        fieldErrors: { date: [code] },
      });
    },
  );

  it.each([
    ['date', 'calendar_date'],
    ['durationMinutes', 'duration_range'],
    ['note', 'max_length'],
  ])('maps validation_failed on %s to field_errors (AC-4)', (field, code) => {
    expect(
      toUpdateContributionOutcome({ code: 'validation_failed', fieldErrors: { [field]: [code] } }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { [field]: [code] } });
  });

  it('drops unknown fields and keeps the three form fields (AC-4)', () => {
    expect(
      toUpdateContributionOutcome({
        code: 'validation_failed',
        fieldErrors: { note: ['max_length'], workspaceId: ['x'], version: ['min'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { note: ['max_length'] } });
  });

  it.each([
    'stale_write',
    'contribution_not_found',
    'goal_archived',
    'project_archived',
    'forbidden',
    'unexpected',
    'whatever',
  ])('maps %s, with or without fields, to unexpected: it is the banner (AC-4, C2)', (code) => {
    expect(toUpdateContributionOutcome({ code })).toEqual({ kind: 'unexpected' });
    expect(toUpdateContributionOutcome({ code, fieldErrors: { date: [code] } })).toEqual({
      kind: 'unexpected',
    });
  });

  it.each([
    ['only a version error', { code: 'validation_failed', fieldErrors: { version: ['min'] } }],
    ['only unknown fields', { code: 'validation_failed', fieldErrors: { goalId: ['x'] } }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { note: [1] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['a week_finalized without fieldErrors', { code: 'week_finalized' }],
    ['no code', { fieldErrors: { date: ['x'] } }],
  ])('maps %s to unexpected (AC-4)', (_name, body) => {
    expect(toUpdateContributionOutcome(body)).toEqual({ kind: 'unexpected' });
  });

  it.each([null, 'x', [], undefined])('maps the body %j to unexpected (AC-4)', (body) => {
    expect(toUpdateContributionOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});
