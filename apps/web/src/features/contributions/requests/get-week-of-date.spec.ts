import { getWeekOfDate } from './get-week-of-date';

const fetchMock = vi.fn<typeof fetch>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const WEEK = { weekStart: '2026-12-07', weekEnd: '2026-12-13' };

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getWeekOfDate request (US-04-13-web AC-1)', () => {
  it('GETs the same-origin route once with the date and maps a 200 to the week (AC-1)', async () => {
    reply(200, WEEK);

    await expect(getWeekOfDate('2026-12-09')).resolves.toEqual({ kind: 'week', week: WEEK });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(new URL(url, 'http://x').pathname).toBe('/api/weeks/of');
    expect(new URL(url, 'http://x').searchParams.get('date')).toBe('2026-12-09');
    expect(init?.method ?? 'GET').toBe('GET');
  });

  it.each([
    ['not an object', 'x'],
    ['a null body', null],
    ['no weekEnd', { weekStart: '2026-12-07' }],
    ['a numeric weekStart', { weekStart: 1, weekEnd: '2026-12-13' }],
  ])('is failed for a 200 body with %s (AC-1)', async (_name, body) => {
    reply(200, body);

    await expect(getWeekOfDate('2026-12-09')).resolves.toEqual({ kind: 'failed' });
  });

  it.each([
    ['a 401 session_expired', 401, { code: 'session_expired' }],
    ['a 401 session_missing', 401, { code: 'session_missing' }],
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 with no body', 500, undefined],
  ])(
    'is failed for %s, without a retry and without a redirect (AC-1)',
    async (_n, status, body) => {
      reply(status, body);

      await expect(getWeekOfDate('2026-12-09')).resolves.toEqual({ kind: 'failed' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('is failed, not a rejection, for an unreadable 200 body and for a network error (AC-1)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));
    await expect(getWeekOfDate('2026-12-09')).resolves.toEqual({ kind: 'failed' });

    fetchMock.mockRejectedValue(new TypeError('network'));
    await expect(getWeekOfDate('2026-12-09')).resolves.toEqual({ kind: 'failed' });
  });
});
