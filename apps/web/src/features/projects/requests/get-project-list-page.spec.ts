import { getProjectListPage } from './get-project-list-page';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const item = { id: 'p-1', name: 'Health Plan', priority: 'P1', status: 'active', goalCount: 2 };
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

describe('getProjectListPage', () => {
  it('GETs the same-origin BFF route once with the status and no limit or cursor (AC-1, AC-2)', async () => {
    reply(200, { items: [], nextCursor: null });

    await getProjectListPage('archived', null, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(init?.method ?? 'GET').toBe('GET');
    expect(called().pathname).toBe('/api/projects');
    expect(Object.fromEntries(called().searchParams)).toEqual({ status: 'archived' });
  });

  it('sends the cursor encoded when there is one (AC-2)', async () => {
    reply(200, { items: [], nextCursor: null });

    await getProjectListPage('active', 'a b/c=?', redirectIfEnded);

    expect(called().searchParams.get('cursor')).toBe('a b/c=?');
    expect(called().searchParams.get('status')).toBe('active');
  });

  it('maps a 200 to the page with each count (AC-1, AC-2)', async () => {
    reply(200, { items: [item, { ...item, id: 'p-2', goalCount: 0 }], nextCursor: 'CUR' });

    expect(await getProjectListPage('active', null, redirectIfEnded)).toEqual({
      kind: 'page',
      page: { items: [item, { ...item, id: 'p-2', goalCount: 0 }], nextCursor: 'CUR' },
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
    ['an item with a bad status', { items: [{ ...item, status: 'x' }], nextCursor: null }],
    ['an item without a count', { items: [{ ...item, goalCount: undefined }], nextCursor: null }],
    ['an item with a negative count', { items: [{ ...item, goalCount: -1 }], nextCursor: null }],
    ['an item with a fractional count', { items: [{ ...item, goalCount: 1.5 }], nextCursor: null }],
    ['an item with a string count', { items: [{ ...item, goalCount: '2' }], nextCursor: null }],
  ])('maps a 200 with %s to failed (AC-4, AC-6)', async (_name, body) => {
    reply(200, body);

    expect(await getProjectListPage('active', null, redirectIfEnded)).toEqual({ kind: 'failed' });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded accepts the body (AC-4)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await getProjectListPage('active', null, redirectIfEnded)).toEqual({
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
  ])('maps %s to failed, never rejects, never retries (AC-4)', async (_name, arrange) => {
    arrange();

    await expect(getProjectListPage('active', 'CUR', redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-4)', async () => {
    reply(500, { code: 'session_expired' });

    await getProjectListPage('active', null, redirectIfEnded);

    expect(redirectIfEnded).not.toHaveBeenCalled();
  });
});
