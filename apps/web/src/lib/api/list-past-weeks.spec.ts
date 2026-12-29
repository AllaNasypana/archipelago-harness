// @vitest-environment node
import { listPastWeeks } from './list-past-weeks';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const week = (extra: object = {}) => ({
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  timeZone: 'Europe/Kyiv',
  status: 'finalized',
  finalizedAt: '2026-11-30T23:30:00.000Z',
  ...extra,
});
const pending = week({ weekStart: '2026-11-16', status: 'pending', finalizedAt: null });
const page = { items: [week(), pending], nextCursor: 'C1', firstWeekEnd: '2026-11-22' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const call = () => fetchMock.mock.calls[0] as [string, RequestInit];
const urlOf = () => new URL(call()[0]);

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset().mockResolvedValue(json(page));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('listPastWeeks request (AC-1, AC-2)', () => {
  it('GETs the weeks once with limit=25, the bearer, no-store and a timeout (AC-1)', async () => {
    await expect(listPastWeeks()).resolves.toEqual({ ok: true, data: page });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf().origin + urlOf().pathname).toBe(
      'http://localhost:3001/api/v1/reflections/weeks',
    );
    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ limit: '25' });
    const init = call()[1];
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('sends the cursor next to limit=25 when given (AC-2)', async () => {
    await listPastWeeks('a b/c=?');

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ limit: '25', cursor: 'a b/c=?' });
  });

  it('passes a token failure through without calling the api (AC-6)', async () => {
    const failure = { ok: false, status: 401, error: { code: 'session_missing' } } as const;
    liveToken.mockResolvedValue(failure);

    await expect(listPastWeeks()).resolves.toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('listPastWeeks failures (AC-2, AC-5, AC-6)', () => {
  it.each(['session_invalid', 'session_expired'])('keeps a 401 %s (AC-6)', async (code) => {
    fetchMock.mockResolvedValue(json({ code }, 401));

    await expect(listPastWeeks()).resolves.toEqual({ ok: false, status: 401, error: { code } });
  });

  it('keeps a 400 on the cursor (AC-2)', async () => {
    const error = { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } };
    fetchMock.mockResolvedValue(json(error, 400));

    await expect(listPastWeeks('bad')).resolves.toEqual({ ok: false, status: 400, error });
  });

  it.each([
    ['another status', () => fetchMock.mockResolvedValue(json({ code: 'forbidden' }, 403))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('late', 'TimeoutError'))],
    [
      'a 200 without firstWeekEnd',
      () => fetchMock.mockResolvedValue(json({ items: [], nextCursor: null })),
    ],
    [
      'a 200 with an unknown status',
      () => fetchMock.mockResolvedValue(json({ ...page, items: [week({ status: 'open' })] })),
    ],
    [
      'a 200 with a mistyped item field',
      () => fetchMock.mockResolvedValue(json({ ...page, items: [week({ timeZone: 3 })] })),
    ],
  ])('returns unexpected for %s, without a retry (AC-5)', async (_name, arrange) => {
    arrange();

    await expect(listPastWeeks()).resolves.toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
