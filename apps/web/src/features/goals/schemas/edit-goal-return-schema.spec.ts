import { editGoalReturnSchema } from './edit-goal-return-schema';

describe('editGoalReturnSchema', () => {
  it('accepts from=list (AC-2)', () => {
    expect(editGoalReturnSchema.parse({ from: 'list' }).from).toBe('list');
  });

  it.each([
    ['from=x', { from: 'x' }],
    ['from=//evil.example', { from: '//evil.example' }],
    ['from as an array', { from: ['list', 'list'] }],
    ['missing from', {}],
  ])('turns %s into undefined (AC-2)', (_name, query) => {
    expect(editGoalReturnSchema.parse(query).from).toBeUndefined();
  });
});
