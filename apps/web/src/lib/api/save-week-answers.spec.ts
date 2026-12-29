// @vitest-environment node
import { saveWeekAnswers } from './save-week-answers';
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

const body = { ...stored, version: 1 };

describe('saveWeekAnswers (AC-2, AC-3)', () => {
  it('sends the three answers and the version only, and returns the new version (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(stored));

    const result = await saveWeekAnswers(WEEK, { ...body, weekStart: WEEK } as typeof body);

    expect(result).toEqual({ ok: true, data: { version: 2 } });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL_OF_WEEK);
    expect(init.method).toBe('PUT');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it.each(['stale_write', 'week_finalized'])('passes 409 %s (AC-3)', async (code) => {
    fetchMock.mockResolvedValue(json({ code }, 409));

    expect(await saveWeekAnswers(WEEK, body)).toEqual({ ok: false, status: 409, error: { code } });
  });

  it.each([
    ['a 200 with a text version', 200, { ...stored, version: '2' }],
    ['a 200 with an empty object', 200, {}],
    ['an unknown code', 409, { code: 'something_else' }],
  ])('is unexpected for %s (AC-3)', async (_name, status, answer) => {
    fetchMock.mockResolvedValue(json(answer, status));

    expect(await saveWeekAnswers(WEEK, body)).toMatchObject(unexpected);
  });

  it('logs nothing, so no answer text (AC-3)', async () => {
    fetchMock.mockRejectedValue(new Error(body.wentWell));

    expect(await saveWeekAnswers(WEEK, body)).toMatchObject(unexpected);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
