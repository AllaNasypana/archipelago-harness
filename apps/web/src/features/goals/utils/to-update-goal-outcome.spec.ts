import { toUpdateGoalOutcome } from './to-update-goal-outcome';

describe('toUpdateGoalOutcome', () => {
  it('maps stale_write to stale by its code (AC-3)', () => {
    expect(toUpdateGoalOutcome({ code: 'stale_write' })).toEqual({ kind: 'stale' });
  });

  it('maps goal_archived to archived with the cause goal (AC-4)', () => {
    expect(toUpdateGoalOutcome({ code: 'goal_archived' })).toEqual({
      kind: 'archived',
      cause: 'goal',
    });
  });

  it('maps project_archived to archived with the cause project (AC-4)', () => {
    expect(toUpdateGoalOutcome({ code: 'project_archived' })).toEqual({
      kind: 'archived',
      cause: 'project',
    });
  });

  it('maps goal_name_taken with its fieldErrors.name (AC-2)', () => {
    expect(
      toUpdateGoalOutcome({
        code: 'goal_name_taken',
        fieldErrors: { name: ['goal_name_taken'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { name: ['goal_name_taken'] } });
  });

  it('maps validation_failed with the four form fields and drops others (AC-2)', () => {
    expect(
      toUpdateGoalOutcome({
        code: 'validation_failed',
        fieldErrors: {
          name: ['min_length'],
          priority: ['is_in'],
          description: ['max_length'],
          deadline: ['calendar_date'],
          version: ['min'],
          projectId: ['is_uuid'],
        },
      }),
    ).toEqual({
      kind: 'field_errors',
      fieldErrors: {
        name: ['min_length'],
        priority: ['is_in'],
        description: ['max_length'],
        deadline: ['calendar_date'],
      },
    });
  });

  it.each([
    ['only a version error', { code: 'validation_failed', fieldErrors: { version: ['min'] } }],
    ['only a projectId error', { code: 'validation_failed', fieldErrors: { projectId: ['x'] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['a 409 name taken without fieldErrors', { code: 'goal_name_taken' }],
    ['an unknown code', { code: 'whatever', fieldErrors: { name: ['x'] } }],
    ['forbidden', { code: 'forbidden' }],
    ['goal_not_found', { code: 'goal_not_found' }],
    ['a code that only resembles stale', { code: 'stale' }],
  ])('maps %s to unexpected (AC-2)', (_name, body) => {
    expect(toUpdateGoalOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});

describe('toUpdateGoalOutcome goal_deadline_before_today (US-04-21-web AC-4)', () => {
  it('maps the code with fieldErrors.deadline to field_errors (AC-4)', () => {
    expect(
      toUpdateGoalOutcome({
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { deadline: ['goal_deadline_before_today'] } });
  });

  it('maps the code without fieldErrors to unexpected (AC-4)', () => {
    expect(toUpdateGoalOutcome({ code: 'goal_deadline_before_today' })).toEqual({
      kind: 'unexpected',
    });
  });

  it('still maps stale_write to stale (AC-4)', () => {
    expect(toUpdateGoalOutcome({ code: 'stale_write' })).toEqual({ kind: 'stale' });
  });
});
