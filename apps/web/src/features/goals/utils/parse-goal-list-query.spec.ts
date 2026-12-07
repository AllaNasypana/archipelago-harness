import { parseGoalListQuery } from './parse-goal-list-query';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const INVALID_CURSOR = {
  ok: false,
  error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
};

describe('parseGoalListQuery', () => {
  it('returns the default filters and no cursor for an empty query (AC-2, AC-4)', () => {
    const result = parseGoalListQuery({});

    expect(result).toEqual({ ok: true, filters: { view: 'active' }, cursor: undefined });
  });

  it('returns one cursor as it is, with no length bound (AC-2)', () => {
    const cursor = 'x'.repeat(2000);

    expect(parseGoalListQuery({ cursor })).toMatchObject({ ok: true, cursor });
  });

  it.each([
    ['an empty cursor', ''],
    ['a repeated cursor', ['a', 'b']],
    ['a repeated empty cursor', ['', '']],
  ])(
    'answers validation_failed with cursor invalid_cursor for %s, never dropping it (AC-2, AC-4)',
    (_name, cursor) => {
      expect(parseGoalListQuery({ cursor })).toEqual(INVALID_CURSOR);
    },
  );

  it('parses the filters by the URL schema: a known value is kept, lower-cased id (AC-3)', () => {
    const result = parseGoalListQuery({
      view: 'all',
      status: 'completed',
      projectId: ID.toUpperCase(),
      priority: '2',
    });

    expect(result).toMatchObject({
      ok: true,
      filters: { view: 'all', status: 'completed', projectId: ID, priority: '2' },
    });
  });

  it.each([
    [{ view: 'nope', status: 'x', priority: '9', projectId: 'junk' }, { view: 'active' }],
    [{ view: ['all', 'archived'], status: ['active', 'completed'] }, { view: 'active' }],
  ])('drops an unknown or repeated filter value (AC-3)', (query, filters) => {
    expect(parseGoalListQuery(query)).toMatchObject({ ok: true, filters });
  });

  it('ignores a browser-sent limit and any other key (AC-1)', () => {
    const result = parseGoalListQuery({ limit: '100', workspaceId: 'x', view: 'archived' });

    expect(result).toEqual({ ok: true, filters: { view: 'archived' }, cursor: undefined });
  });
});
