import { goalListFilterSchema } from './goal-list-filter-schema';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const DEFAULT = { view: 'active', status: undefined, projectId: undefined, priority: undefined };

describe('goalListFilterSchema', () => {
  it('reads no parameter as the Active view without filters (AC-3)', () => {
    expect(goalListFilterSchema.parse({})).toEqual(DEFAULT);
  });

  it('reads a valid combination as it is (AC-2, AC-3)', () => {
    expect(
      goalListFilterSchema.parse({
        view: 'archived',
        status: 'completed',
        projectId: ID,
        priority: '2',
      }),
    ).toEqual({ view: 'archived', status: 'completed', projectId: ID, priority: '2' });
  });

  it.each(['active', 'archived', 'all'])('accepts view=%s (AC-3)', (view) => {
    expect(goalListFilterSchema.parse({ view }).view).toBe(view);
  });

  it.each(['Archived', 'deleted', '', 'ALL', ' all'])(
    'falls back to the Active view for view="%s" and keeps the other filters (AC-4)',
    (view) => {
      expect(goalListFilterSchema.parse({ view, status: 'completed' })).toEqual({
        ...DEFAULT,
        status: 'completed',
      });
    },
  );

  it.each(['active', 'completed'])('accepts status=%s (AC-2)', (status) => {
    expect(goalListFilterSchema.parse({ status }).status).toBe(status);
  });

  it.each(['all', 'archived', 'Completed', '', 'done'])(
    'drops status="%s" only (AC-4)',
    (status) => {
      expect(goalListFilterSchema.parse({ view: 'all', status })).toEqual({
        ...DEFAULT,
        view: 'all',
      });
    },
  );

  it.each(['1', '2', '3'])('accepts priority=%s (AC-2)', (priority) => {
    expect(goalListFilterSchema.parse({ priority }).priority).toBe(priority);
  });

  it.each(['0', '4', 'P1', '', '01', '1.0', '-1'])('drops priority="%s" (AC-4)', (priority) => {
    expect(goalListFilterSchema.parse({ priority }).priority).toBeUndefined();
  });

  it('lower-cases an upper-case UUID, the wire form (AC-4, ADR-005)', () => {
    expect(goalListFilterSchema.parse({ projectId: ID.toUpperCase() }).projectId).toBe(ID);
  });

  it.each(['', 'abc', '123', `${ID}x`, ID.slice(1), 'not-a-uuid'])(
    'drops the non-UUID projectId "%s" (AC-4)',
    (projectId) => {
      expect(goalListFilterSchema.parse({ projectId }).projectId).toBeUndefined();
    },
  );

  it.each([
    ['view', ['all', 'archived'], 'view'],
    ['status', ['active', 'completed'], 'status'],
    ['priority', ['1', '2'], 'priority'],
    ['projectId', [ID, ID], 'projectId'],
  ] as const)('treats a repeated %s as the default for it (AC-4)', (key, values, field) => {
    const parsed = goalListFilterSchema.parse({ [key]: [...values] });

    expect(parsed[field]).toBe(field === 'view' ? 'active' : undefined);
  });

  it('ignores unknown keys such as cursor (AC-3)', () => {
    expect(goalListFilterSchema.parse({ cursor: 'x', view: 'all', foo: 'bar' })).toEqual({
      ...DEFAULT,
      view: 'all',
    });
  });

  it('never throws, whatever the input (AC-4)', () => {
    expect(() =>
      goalListFilterSchema.parse({ view: ['x'], status: 5, projectId: null, priority: {} }),
    ).not.toThrow();
  });
});
