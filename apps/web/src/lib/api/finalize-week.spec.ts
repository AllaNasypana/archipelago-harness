// @vitest-environment node
import { finalizeWeek } from './finalize-week';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-16';
const BODY = { reviewVersion: 'a'.repeat(64), answersVersion: 2 };
const FINALIZED = {
  weekStart: WEEK,
  weekEnd: '2026-11-22',
  timeZone: 'Europe/Kyiv',
  status: 'finalized',
  finalizedAt: '2026-11-27T23:30:00.000Z',
};

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  vi.mocked(getLiveAccessToken).mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('finalizeWeek (AC-3, AC-5)', () => {
  it('posts the two versions with the bearer and no-store (AC-3)', async () => {
    fetchMock.mockResolvedValue(json(FINALIZED));

    const result = await finalizeWeek(WEEK, { ...BODY, weekStart: WEEK } as typeof BODY);

    expect(result).toEqual({ ok: true, data: null });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://localhost:3001/api/v1/reflections/weeks/${WEEK}/finalize`);
    expect(init.method).toBe('POST');
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(JSON.parse(init.body as string)).toEqual(BODY);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [409, 'week_review_changed'],
  ])('passes %i %s on (AC-5)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await finalizeWeek(WEEK, BODY)).toEqual({ ok: false, status, error: { code } });
  });

  it.each([
    ['a 200 of a pending week', 200, { ...FINALIZED, status: 'pending', finalizedAt: null }],
    ['a 200 with an empty object', 200, {}],
    ['another success status', 201, FINALIZED],
    ['an unknown code', 409, { code: 'something_else' }],
    ['a 500', 500, { code: 'internal_error' }],
  ])('is unexpected for %s (AC-5)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await finalizeWeek(WEEK, BODY)).toMatchObject(unexpected);
  });

  it('is unexpected for a network error, without a second call (AC-5)', async () => {
    fetchMock.mockRejectedValue(new Error('down'));

    expect(await finalizeWeek(WEEK, BODY)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
