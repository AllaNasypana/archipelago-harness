import { editReturnSchema } from './edit-return-schema';

describe('editReturnSchema', () => {
  it('accepts from=list with a status (AC-3)', () => {
    expect(editReturnSchema.parse({ from: 'list', status: 'all' })).toEqual({
      from: 'list',
      status: 'all',
    });
  });

  it('parses status=archived (AC-3)', () => {
    expect(editReturnSchema.parse({ from: 'list', status: 'archived' })).toMatchObject({
      status: 'archived',
    });
  });

  it.each([
    ['from=x', { from: 'x' }],
    ['from=//evil.example', { from: '//evil.example' }],
    ['from as an array', { from: ['list', 'list'] }],
    ['missing from', {}],
  ])('turns %s into undefined (AC-3)', (_name, query) => {
    expect(editReturnSchema.parse(query).from).toBeUndefined();
  });

  it.each([
    ['status=x', { from: 'list', status: 'x' }],
    ['status as an array', { from: 'list', status: ['all'] }],
    ['missing status', { from: 'list' }],
  ])('turns %s into undefined without failing (AC-3)', (_name, query) => {
    expect(editReturnSchema.parse(query)).toEqual({ from: 'list', status: undefined });
  });
});
