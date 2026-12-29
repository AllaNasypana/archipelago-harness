import { getPastWeeksPage } from './get-past-weeks-page';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const week = {
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  timeZone: 'Europe/Kyiv',
  status: 'pending',
  finalizedAt: null,
};
const page = { items: [week], nextCursor: 'C1', firstWeekEnd: '2026-11-22' };
const reply = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const called = () => new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');
const run = (cursor: string | null = null) => getPastWeeksPage(cursor, redirectIfEnded);

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getPastWeeksPage (AC-2, AC-5, AC-6)', () => {
  it('maps a 200 of the BFF route to the page, with no query for page 1 (AC-5)', async () => {
    reply(200, page);

    await expect(run()).resolves.toEqual({ kind: 'page', page });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(called().pathname).toBe('/api/reflections/weeks');
    expect([...called().searchParams]).toEqual([]);
  });

  it('sends the cursor encoded after page 1 (AC-2)', async () => {
    reply(200, page);

    await run('a b/c=?');

    expect(Object.fromEntries(called().searchParams)).toEqual({ cursor: 'a b/c=?' });
  });

  it('is session_ended when the handler accepts the 401 (AC-6)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(run()).resolves.toEqual({ kind: 'session_ended' });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['no firstWeekEnd', 200, { items: [], nextCursor: null }],
    ['a bad nextCursor', 200, { ...page, nextCursor: 5 }],
    ['an unknown status', 200, { ...page, items: [{ ...week, status: 'open' }] }],
    ['a mistyped finalizedAt', 200, { ...page, items: [{ ...week, finalizedAt: 1 }] }],
  ])('is failed for %s, without a retry (AC-5)', async (_name, status, body) => {
    reply(status, body);

    await expect(run()).resolves.toEqual({ kind: 'failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is failed, not a rejection, for a network error (AC-5)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });
});
