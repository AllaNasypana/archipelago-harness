import { deadlineVectors } from '@archipelago/shared/validation-vectors';
import { parseCreateGoalBody } from './parse-create-goal-body';

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const valid = {
  name: 'Run',
  projectId: PROJECT_ID,
  priority: 'P1',
  description: 'Notes',
  deadline: '2026-06-15',
};
const fieldErrorsOf = (result: ReturnType<typeof parseCreateGoalBody>) =>
  (result as { error: { fieldErrors?: Record<string, string[]> } }).error.fieldErrors;

describe('parseCreateGoalBody (AC-7)', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-7)', (_name, json) => {
    expect(parseCreateGoalBody(json)).toEqual({ ok: false, error: { code: 'validation_failed' } });
  });

  it('accepts a valid body and rebuilds it from the five known keys (AC-7)', () => {
    expect(parseCreateGoalBody(valid)).toEqual({ ok: true, data: valid });
  });

  it('drops workspaceId and every other unknown key (AC-7)', () => {
    const result = parseCreateGoalBody({
      ...valid,
      workspaceId: PROJECT_ID,
      status: 'completed',
      progress: 100,
    });

    expect(result.ok).toBe(true);
    expect(Object.keys((result as { data: object }).data).sort()).toEqual([
      'deadline',
      'description',
      'name',
      'priority',
      'projectId',
    ]);
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', '  \n '],
  ])('stores a %s description as null (AC-7)', (_name, description) => {
    expect(parseCreateGoalBody({ ...valid, description })).toMatchObject({
      ok: true,
      data: { description: null },
    });
  });

  it.each([
    ['absent', undefined],
    ['null', null],
  ])('stores a %s deadline as null (AC-7)', (_name, deadline) => {
    expect(parseCreateGoalBody({ ...valid, deadline })).toMatchObject({
      ok: true,
      data: { deadline: null },
    });
  });

  it.each(deadlineVectors.reject.map((v) => [v.note, v.value] as const))(
    'rejects the deadline vector "%s", the empty text included (AC-7)',
    (_note, deadline) => {
      expect(fieldErrorsOf(parseCreateGoalBody({ ...valid, deadline }))).toEqual({
        deadline: ['calendar_date'],
      });
    },
  );

  it('normalizes the name like the form (AC-7)', () => {
    expect(parseCreateGoalBody({ ...valid, name: '  Run   fast ' })).toMatchObject({
      ok: true,
      data: { name: 'Run fast' },
    });
  });

  it('reports the first code of each failing field (AC-7)', () => {
    expect(
      parseCreateGoalBody({
        name: 'A',
        projectId: 'x',
        priority: 'P4',
        description: 'a'.repeat(1001),
        deadline: '2026-13-01',
      }),
    ).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: {
          name: ['min_length'],
          projectId: ['is_uuid'],
          priority: ['is_in'],
          description: ['max_length'],
          deadline: ['calendar_date'],
        },
      },
    });
  });

  it('reports a missing projectId as is_uuid and a missing priority as is_in (AC-7)', () => {
    const fieldErrors = fieldErrorsOf(parseCreateGoalBody({ name: 'Run' }));

    expect(fieldErrors?.projectId).toEqual(['is_uuid']);
    expect(fieldErrors?.priority).toEqual(['is_in']);
    expect(Object.keys(fieldErrors ?? {})).not.toContain('description');
    expect(Object.keys(fieldErrors ?? {})).not.toContain('deadline');
  });
});
