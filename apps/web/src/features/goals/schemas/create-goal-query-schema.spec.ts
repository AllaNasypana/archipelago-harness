import { createGoalQuerySchema } from './create-goal-query-schema';

describe('createGoalQuerySchema', () => {
  it.each([
    ['an absent key', {}],
    ['an undefined value', { projectId: undefined }],
  ])('reads %s as undefined, the only "no value" (AC-1, AC-6, R4)', (_name, query) => {
    expect(createGoalQuerySchema.parse(query).projectId).toBeUndefined();
  });

  it.each([
    ['a UUID', '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f'],
    ['text that is no UUID', 'x'],
    ['the empty string', ''],
    ['an uppercase UUID, not normalized', '0190F5B8-5C2E-7A3B-9D4F-0A1B2C3D4E5F'],
  ])('keeps %s as it is (AC-1, AC-2, R4)', (_name, projectId) => {
    expect(createGoalQuerySchema.parse({ projectId }).projectId).toBe(projectId);
  });

  it.each([
    ['a repeated key', ['a', 'b']],
    ['an empty array', []],
    ['a number', 5],
    ['null', null],
  ])('turns %s into the empty string, never into undefined (AC-2, R4)', (_name, projectId) => {
    expect(createGoalQuerySchema.parse({ projectId }).projectId).toBe('');
  });

  it('ignores other keys without failing (AC-2)', () => {
    expect(createGoalQuerySchema.parse({ projectId: 'x', from: 'list' }).projectId).toBe('x');
  });
});
