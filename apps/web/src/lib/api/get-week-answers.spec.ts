// @vitest-environment node
import { getWeekAnswers } from './get-week-answers';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-16';
const URL_OF_WEEK = `http://localhost:3001/api/v1/reflections/weeks/${WEEK}/answers`;
const stored = {
  wentWell: 'Shipped',
  didNotGoAsPlanned: '',
  willChangeNextWeek: ' sleep\n',
  version: 2,
};

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getWeekAnswers (AC-4)', () => {
  it('reads the week with the token, no-store and a 5000 ms timeout; four fields (AC-4)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json({ ...stored, workspaceId: 'w' }));

    expect(await getWeekAnswers(WEEK)).toEqual({ ok: true, data: stored });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL_OF_WEEK);
    expect(init.method ?? 'GET').toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it.each([
    ['a missing answer', { ...stored, wentWell: undefined }],
    ['a null answer', { ...stored, willChangeNextWeek: null }],
    ['a version that is a text', { ...stored, version: '2' }],
    ['a JSON null body', null],
  ])('is unexpected for a 200 with %s (AC-4)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await getWeekAnswers(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    [400, 'validation_failed'],
    [409, 'stale_write'],
    [500, 'internal_error'],
  ])('is unexpected for an api %i %s (AC-4)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getWeekAnswers(WEEK)).toMatchObject(unexpected);
  });

  it('is unexpected when the api does not answer (AC-4)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));

    expect(await getWeekAnswers(WEEK)).toMatchObject(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])('passes 401 %s (Session)', async (code) => {
    fetchMock.mockResolvedValue(json({ code }, 401));

    expect(await getWeekAnswers(WEEK)).toEqual({ ok: false, status: 401, error: { code } });
  });
});
