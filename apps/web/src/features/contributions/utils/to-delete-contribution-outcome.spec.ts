import { toDeleteContributionOutcome } from './to-delete-contribution-outcome';

describe('toDeleteContributionOutcome (US-04-08-web AC-4, AC-5, AC-6, AC-7, ADR-008)', () => {
  it.each([
    ['contribution_not_found', { kind: 'deleted' }],
    ['week_finalized', { kind: 'not_deletable' }],
    ['project_archived', { kind: 'not_deletable' }],
    ['goal_archived', { kind: 'not_deletable' }],
    ['stale_write', { kind: 'stale' }],
    ['goal_completed', { kind: 'goal_completed' }],
  ])('maps %s by its code to %j, with or without fields (AC-4, AC-5, AC-6)', (code, outcome) => {
    expect(toDeleteContributionOutcome({ code })).toEqual(outcome);
    expect(toDeleteContributionOutcome({ code, fieldErrors: { date: [code] } })).toEqual(outcome);
  });

  it.each(['forbidden', 'validation_failed', 'unexpected', 'goal_not_active_on_date', 'whatever'])(
    'maps %s to unexpected: it is the banner (AC-7)',
    (code) => {
      expect(toDeleteContributionOutcome({ code })).toEqual({ kind: 'unexpected' });
    },
  );

  it.each([
    ['no code', {}],
    ['a numeric code', { code: 7 }],
    ['a null code', { code: null }],
    ['null', null],
    ['an array', [{ code: 'week_finalized' }]],
    ['a string', 'week_finalized'],
    ['undefined', undefined],
  ])('maps %s to unexpected (AC-7)', (_name, body) => {
    expect(toDeleteContributionOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});
