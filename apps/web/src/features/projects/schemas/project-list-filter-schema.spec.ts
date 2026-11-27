import { projectListFilterSchema } from './project-list-filter-schema';

describe('projectListFilterSchema', () => {
  it.each(['active', 'archived', 'all'])('accepts status=%s (AC-2)', (status) => {
    expect(projectListFilterSchema.parse({ status })).toEqual({ status });
  });

  it.each([
    ['missing', {}],
    ['empty', { status: '' }],
    ['wrong case', { status: 'Archived' }],
    ['unknown', { status: 'deleted' }],
    ['padded', { status: ' all' }],
    ['repeated (array)', { status: ['archived', 'all'] }],
    ['a number', { status: 1 }],
    ['undefined', { status: undefined }],
  ])('falls back to active for %s (AC-2)', (_name, input) => {
    expect(projectListFilterSchema.parse(input)).toEqual({ status: 'active' });
  });

  it('ignores unknown keys (AC-2)', () => {
    expect(projectListFilterSchema.parse({ status: 'all', cursor: 'x', page: '2' })).toEqual({
      status: 'all',
    });
  });
});
