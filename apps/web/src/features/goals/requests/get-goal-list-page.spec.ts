import { getGoalListPage } from './get-goal-list-page';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const item = {
  id: 'g-1',
  name: 'Run',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  project: { name: 'Health Plan', archived: false },
};
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const called = () => new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getGoalListPage', () => {
  it('GETs the same-origin BFF route once with the filters and no limit or cursor (AC-1, AC-2)', async () => {
    reply(200, { items: [], nextCursor: null });

    await getGoalListPage(
      { view: 'all', status: 'completed', projectId: ID, priority: '2' },
      null,
      redirectIfEnded,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(init?.method ?? 'GET').toBe('GET');
    expect(called().pathname).toBe('/api/goals');
    expect(Object.fromEntries(called().searchParams)).toEqual({
      view: 'all',
      status: 'completed',
      projectId: ID,
      priority: '2',
    });
  });

  it('sends the cursor encoded when there is one (AC-2)', async () => {
    reply(200, { items: [], nextCursor: null });

    await getGoalListPage({ view: 'active' }, 'a b/c=?', redirectIfEnded);

    expect(called().searchParams.get('cursor')).toBe('a b/c=?');
  });

  it('maps a 200 to the page (AC-1, AC-2)', async () => {
    reply(200, { items: [item], nextCursor: 'CUR' });

    expect(await getGoalListPage({ view: 'active' }, null, redirectIfEnded)).toEqual({
      kind: 'page',
      page: { items: [item], nextCursor: 'CUR' },
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['no body', undefined],
    ['an array', []],
    ['no items', { nextCursor: null }],
    ['items that is not a list', { items: 'x', nextCursor: null }],
    ['a nextCursor that is a number', { items: [], nextCursor: 3 }],
    ['an item without a name', { items: [{ ...item, name: undefined }], nextCursor: null }],
    ['an item with a bad priority', { items: [{ ...item, priority: 'P9' }], nextCursor: null }],
  ])('maps a 200 with %s to failed (AC-4, AC-8)', async (_name, body) => {
    reply(200, body);

    expect(await getGoalListPage({ view: 'active' }, null, redirectIfEnded)).toEqual({
      kind: 'failed',
    });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded accepts the body (AC-5)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await getGoalListPage({ view: 'active' }, null, redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it.each([
    ['a 401 redirectIfEnded does not accept', () => reply(401, { code: 'other' })],
    ['a 401 without a body', () => reply(401)],
    ['a 400 invalid cursor', () => reply(400, { code: 'validation_failed' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 502',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('maps %s to failed, never rejects, never retries (AC-4, AC-8)', async (_name, arrange) => {
    arrange();

    await expect(getGoalListPage({ view: 'active' }, 'CUR', redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-5)', async () => {
    reply(500, { code: 'session_expired' });

    await getGoalListPage({ view: 'active' }, null, redirectIfEnded);

    expect(redirectIfEnded).not.toHaveBeenCalled();
  });
});
