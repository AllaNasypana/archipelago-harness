import { toCreateGoalOutcome } from './to-create-goal-outcome';

describe('toCreateGoalOutcome (AC-3)', () => {
  it('maps goal_name_taken with its fieldErrors.name by code (AC-3)', () => {
    expect(
      toCreateGoalOutcome({
        code: 'goal_name_taken',
        fieldErrors: { name: ['goal_name_taken'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { name: ['goal_name_taken'] } });
  });

  it('maps validation_failed with the five known fields (AC-3)', () => {
    const fieldErrors = {
      name: ['min_length'],
      projectId: ['is_uuid'],
      priority: ['is_in'],
      description: ['max_length'],
      deadline: ['calendar_date'],
    };

    expect(toCreateGoalOutcome({ code: 'validation_failed', fieldErrors })).toEqual({
      kind: 'field_errors',
      fieldErrors,
    });
  });

  it('drops unknown field names and keeps the known ones (AC-3)', () => {
    expect(
      toCreateGoalOutcome({
        code: 'validation_failed',
        fieldErrors: { name: ['min_length'], workspaceId: ['x'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { name: ['min_length'] } });
  });

  it('maps project_archived by its code, with no field errors (AC-3, R6)', () => {
    expect(toCreateGoalOutcome({ code: 'project_archived' })).toEqual({
      kind: 'project_archived',
    });
  });

  it.each([
    ['only unknown fields', { code: 'validation_failed', fieldErrors: { workspaceId: ['x'] } }],
    ['codes that are not an array', { code: 'validation_failed', fieldErrors: { name: 'x' } }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { name: [1] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['a goal_name_taken without fieldErrors', { code: 'goal_name_taken' }],
    ['forbidden', { code: 'forbidden' }],
    ['project_not_found', { code: 'project_not_found' }],
    ['an unknown code', { code: 'whatever', fieldErrors: { name: ['x'] } }],
    ['no code', { fieldErrors: { name: ['x'] } }],
  ])('maps %s to unexpected (AC-3)', (_name, body) => {
    expect(toCreateGoalOutcome(body)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['null', null],
    ['a string', 'x'],
    ['an array', []],
    ['undefined', undefined],
  ])('maps a %s body to unexpected (AC-3)', (_name, body) => {
    expect(toCreateGoalOutcome(body)).toEqual({ kind: 'unexpected' });
  });
});

describe('toCreateGoalOutcome goal_deadline_before_today (US-04-21-web AC-4)', () => {
  it('maps the code with fieldErrors.deadline to field_errors (AC-4)', () => {
    expect(
      toCreateGoalOutcome({
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      }),
    ).toEqual({ kind: 'field_errors', fieldErrors: { deadline: ['goal_deadline_before_today'] } });
  });

  it('maps the code without fieldErrors to unexpected (AC-4)', () => {
    expect(toCreateGoalOutcome({ code: 'goal_deadline_before_today' })).toEqual({
      kind: 'unexpected',
    });
  });
});
