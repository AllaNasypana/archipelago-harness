// @vitest-environment node
import { callGoalTransition } from './call-goal-transition';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const PATH = '/api/v1/goals/{id}/archive';
const goalDto = {
  id: ID,
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: true,
  progress: 40,
  deadline: null,
  version: 4,
  project: { id: 'p-1', name: 'Health', archived: false },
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

const reply = (value: unknown, status: number) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(value), { status }));
const lastCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('callGoalTransition request (AC-2, AC-3)', () => {
  it('sends one POST with the Bearer token, no body, no store and a timeout', async () => {
    reply(goalDto, 200);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await callGoalTransition(ID, PATH);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}/archive`);
    expect(init.method).toBe('POST');
    expect(init.body ?? null).toBeNull();
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.has('cookie')).toBe(false);
  });

  it('encodes the id in the URL path', async () => {
    reply(goalDto, 200);

    await callGoalTransition('a/b?c#d', PATH);

    expect(lastCall()[0]).toBe('http://localhost:3001/api/v1/goals/a%2Fb%3Fc%23d/archive');
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await callGoalTransition(ID, PATH)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('callGoalTransition answers (AC-2, AC-3, AC-6)', () => {
  it('returns only the id of a 200', async () => {
    reply(goalDto, 200);

    expect(await callGoalTransition(ID, PATH)).toEqual({ ok: true, data: { id: ID } });
  });

  it.each([
    ['no id', { ...goalDto, id: undefined }],
    ['no project', { ...goalDto, project: undefined }],
    ['a non-boolean archived', { ...goalDto, archived: 'yes' }],
    ['a non-object body', 'archived'],
  ])('returns unexpected for a 200 with %s', async (_name, value) => {
    reply(value, 200);

    expect(await callGoalTransition(ID, PATH)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 200 with an unreadable body', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await callGoalTransition(ID, PATH)).toMatchObject(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])('passes a 401 %s through', async (code) => {
    reply({ code }, 401);

    expect(await callGoalTransition(ID, PATH)).toEqual({ ok: false, status: 401, error: { code } });
  });

  it('passes a 409 project_archived through as an expected failure (AC-6)', async () => {
    reply({ code: 'project_archived' }, 409);

    expect(await callGoalTransition(ID, PATH)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'project_archived' },
    });
  });

  it.each([
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['400', 400, { code: 'validation_failed', fieldErrors: { id: ['uuid'] } }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'goal_not_found' }],
    ['409 with another code', 409, { code: 'stale_write' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s', async (_name, status, value) => {
    reply(value, status);

    expect(await callGoalTransition(ID, PATH)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await callGoalTransition(ID, PATH)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(goalDto, 200)],
    ['a 409', () => reply({ code: 'project_archived' }, 409)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s', async (_name, arrange) => {
    arrange();

    await callGoalTransition(ID, PATH);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('callGoalTransition extra expected 409 codes (AC-9)', () => {
  it.each(['goal_archived', 'goal_progress_below_100'])(
    'passes a 409 %s through as an expected failure when the caller lists it',
    async (code) => {
      reply({ code }, 409);

      expect(
        await callGoalTransition(ID, PATH, ['goal_archived', 'goal_progress_below_100']),
      ).toEqual({ ok: false, status: 409, error: { code } });
    },
  );

  it.each(['goal_archived', 'goal_progress_below_100'])(
    'returns unexpected for a 409 %s when the caller lists no extra code (Archive, Restore)',
    async (code) => {
      reply({ code }, 409);

      expect(await callGoalTransition(ID, PATH)).toMatchObject(unexpected);
    },
  );

  it('returns unexpected for a 409 code the caller did not list', async () => {
    reply({ code: 'goal_progress_below_100' }, 409);

    expect(await callGoalTransition(ID, PATH, ['goal_archived'])).toMatchObject(unexpected);
  });

  it('keeps project_archived and the two 401s expected when extra codes are listed', async () => {
    reply({ code: 'project_archived' }, 409);
    expect(await callGoalTransition(ID, PATH, ['goal_archived'])).toEqual({
      ok: false,
      status: 409,
      error: { code: 'project_archived' },
    });
    reply({ code: 'session_expired' }, 401);
    expect(await callGoalTransition(ID, PATH, ['goal_archived'])).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_expired' },
    });
  });

  it('does not accept the extra code under another status', async () => {
    reply({ code: 'goal_archived' }, 500);

    expect(await callGoalTransition(ID, PATH, ['goal_archived'])).toMatchObject(unexpected);
  });
});
