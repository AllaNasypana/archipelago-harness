import { parseProjectListQuery } from './parse-project-list-query';

const INVALID_CURSOR = {
  ok: false,
  error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
};

describe('parseProjectListQuery', () => {
  it('returns Active and no cursor for an empty query (AC-7)', () => {
    expect(parseProjectListQuery({})).toEqual({ ok: true, status: 'active', cursor: undefined });
  });

  it.each(['active', 'archived', 'all'])('keeps the known status %s (AC-7)', (status) => {
    expect(parseProjectListQuery({ status })).toMatchObject({ ok: true, status });
  });

  it.each([
    ['an unknown status', { status: 'deleted' }],
    ['a repeated status', { status: ['archived', 'all'] }],
    ['an empty status', { status: '' }],
  ])('falls back to Active for %s (AC-7, D14)', (_name, query) => {
    expect(parseProjectListQuery(query)).toMatchObject({ ok: true, status: 'active' });
  });

  it('returns one cursor as it is, with no length bound (AC-7)', () => {
    const cursor = 'x'.repeat(2000);

    expect(parseProjectListQuery({ cursor })).toMatchObject({ ok: true, cursor });
  });

  it.each([
    ['an empty cursor', ''],
    ['a repeated cursor', ['a', 'b']],
    ['a repeated empty cursor', ['', '']],
  ])(
    'answers validation_failed with cursor invalid_cursor for %s, never dropping it (AC-7)',
    (_name, cursor) => {
      expect(parseProjectListQuery({ cursor })).toEqual(INVALID_CURSOR);
    },
  );

  it('ignores a browser-sent limit and any other key (AC-7)', () => {
    expect(parseProjectListQuery({ limit: '100', workspaceId: 'x', status: 'archived' })).toEqual({
      ok: true,
      status: 'archived',
      cursor: undefined,
    });
  });
});
