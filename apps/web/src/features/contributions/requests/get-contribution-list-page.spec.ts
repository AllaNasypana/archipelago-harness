import { getContributionListPage } from './get-contribution-list-page';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const item = {
  id: 'c-1',
  date: '2026-11-23',
  durationMinutes: 150,
  note: null,
  goal: { id: 'g-1', name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 1,
  weekFinalized: false,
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

describe('getContributionListPage', () => {
  it('GETs the same-origin BFF route once with no query for the first page (AC-2, AC-7)', async () => {
    reply(200, { items: [], nextCursor: null });

    await getContributionListPage({}, null, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(init?.method ?? 'GET').toBe('GET');
    expect(called().pathname).toBe('/api/contributions');
    expect([...called().searchParams]).toEqual([]);
  });

  it('sends the cursor encoded and nothing else (AC-2)', async () => {
    reply(200, { items: [], nextCursor: null });

    await getContributionListPage({}, 'a b/c=?', redirectIfEnded);

    expect(Object.fromEntries(called().searchParams)).toEqual({ cursor: 'a b/c=?' });
  });

  it('sends exactly the present filters, and no key for an absent one (AC-1, AC-5)', async () => {
    reply(200, { items: [], nextCursor: null });
    const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

    await getContributionListPage({ from: '2026-12-01', goalId: ID }, null, redirectIfEnded);

    expect(Object.fromEntries(called().searchParams)).toEqual({ from: '2026-12-01', goalId: ID });
  });

  it('sends the filters with the cursor, and nothing else (AC-1, AC-5)', async () => {
    reply(200, { items: [], nextCursor: null });
    const filters = { from: '2026-12-01', to: '2026-12-09', projectId: 'p-1', goalId: 'g-1' };

    await getContributionListPage(filters, 'C1', redirectIfEnded);

    expect(Object.fromEntries(called().searchParams)).toEqual({ ...filters, cursor: 'C1' });
  });

  it('maps a 200 to the page (AC-1, AC-2)', async () => {
    reply(200, { items: [item], nextCursor: 'C1' });

    await expect(getContributionListPage({}, null, redirectIfEnded)).resolves.toEqual({
      kind: 'page',
      page: { items: [item], nextCursor: 'C1' },
    });
  });

  it.each([
    ['not an object', 'x'],
    ['no items', { nextCursor: null }],
    ['items not an array', { items: {}, nextCursor: null }],
    ['a bad nextCursor', { items: [], nextCursor: 5 }],
    ['an item with no goal', { items: [{ ...item, goal: undefined }], nextCursor: null }],
    [
      'a numeric duration as text',
      { items: [{ ...item, durationMinutes: '5' }], nextCursor: null },
    ],
    ['a non-boolean weekFinalized', { items: [{ ...item, weekFinalized: 1 }], nextCursor: null }],
    ['a note that is a number', { items: [{ ...item, note: 3 }], nextCursor: null }],
    [
      'a Project with no id (US-04-14-web AC-2)',
      {
        items: [{ ...item, project: { name: 'Health Plan', archived: false } }],
        nextCursor: null,
      },
    ],
    [
      'a Project id that is not text (US-04-14-web AC-2)',
      {
        items: [{ ...item, project: { id: 7, name: 'Health Plan', archived: false } }],
        nextCursor: null,
      },
    ],
  ])('is failed for a 200 body with %s (AC-3)', async (_name, body) => {
    reply(200, body);

    await expect(getContributionListPage({}, null, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
  });

  it('is session_ended when the BFF says the session ended, after asking the handler (AC-4)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(getContributionListPage({}, null, redirectIfEnded)).resolves.toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['another 401', 401, { code: 'other' }],
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 with no body', 500, undefined],
  ])('is failed for %s (AC-2, AC-3)', async (_name, status, body) => {
    reply(status, body);

    await expect(getContributionListPage({}, null, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is failed, not a rejection, when fetch rejects, and does not retry (AC-3)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    await expect(getContributionListPage({}, null, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
