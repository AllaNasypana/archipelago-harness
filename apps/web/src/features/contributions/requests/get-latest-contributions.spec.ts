import { getLatestContributions } from './get-latest-contributions';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const called = () => new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const FILTERS = { goalId: GOAL, to: '2026-11-28' };
const items = [
  { id: 'c-1', date: '2026-11-23', durationMinutes: 90, note: 'Run' },
  { id: 'c-2', date: '2026-11-22', durationMinutes: 30, note: null },
];

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getLatestContributions (US-04-11-web AC-1, AC-4, AC-6)', () => {
  it('reads the BFF latest route once with goalId and to only (AC-1)', async () => {
    reply(200, { items });

    await getLatestContributions(FILTERS, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(called().pathname).toBe('/api/contributions/latest');
    expect(Object.fromEntries(called().searchParams)).toEqual(FILTERS);
  });

  it('returns the items of a 200 (AC-1)', async () => {
    reply(200, { items });

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'items',
      items,
    });
  });

  it('returns an empty list as items (AC-1)', async () => {
    reply(200, { items: [] });

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'items',
      items: [],
    });
  });

  it.each([
    ['a non-array items', { items: 'x' }],
    ['no items', {}],
    ['a null body', null],
  ])('returns failed for 200 with %s (AC-4)', async (_name, body) => {
    reply(200, body);

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
  });

  it('returns session_ended for a 401 the session handler takes (AC-6)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it('returns failed for a 401 the session handler leaves (AC-4)', async () => {
    reply(401, { code: 'forbidden' });

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
  });

  it('returns failed for a 500 (AC-4)', async () => {
    reply(500, { code: 'unexpected' });

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
  });

  it('returns failed, never a rejection, for a network error (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    await expect(getLatestContributions(FILTERS, redirectIfEnded)).resolves.toEqual({
      kind: 'failed',
    });
  });
});
