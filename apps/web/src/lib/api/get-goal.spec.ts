// @vitest-environment node
import { getGoal, isGoalReadBody } from './get-goal';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const ID = '0b6c1f0e-5a3d-4c57-9d0e-2f7f4e1a9c11';
const goal = {
  id: ID,
  name: 'Run a marathon',
  description: 'Train weekly',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 72,
  deadline: '2026-11-23',
  overdue: false,
  archivedWithProject: false,
  version: 4,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const apiBody = {
  ...goal,
  createdAt: '2026-11-01T10:00:00.000Z',
  projectId: 'p-1',
  extra: 'dropped',
  project: { ...goal.project, extra: 'dropped' },
};

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'info');
  vi.spyOn(console, 'warn');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

describe('getGoal', () => {
  it('passes a token failure through without calling the api (AC-4)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await getGoal(ID)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends one GET with the Bearer token, no store, no body, a 5000 ms timeout (AC-1)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(apiBody);

    await getGoal(ID);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}`);
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(init.body).toBeUndefined();
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('encodes the id in the URL path (AC-4)', async () => {
    reply(apiBody);

    await getGoal('a/b?c#d');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe('http://localhost:3001/api/v1/goals/a%2Fb%3Fc%23d');
  });

  it('returns the UI fields and the version from a 200: no createdAt or projectId (AC-3)', async () => {
    reply(apiBody);

    expect(await getGoal(ID)).toEqual({ ok: true, data: goal });
  });

  it.each([
    ['overdue true with a deadline', { overdue: true }],
    ['overdue false with a null deadline', { deadline: null, overdue: false }],
    ['overdue false with a past deadline', { deadline: '2020-01-01', overdue: false }],
  ])('returns the flag as sent for %s (AC-4)', async (_name, patch) => {
    reply({ ...apiBody, ...patch });

    expect(await getGoal(ID)).toEqual({ ok: true, data: { ...goal, ...patch } });
  });

  it.each([
    ['overdue is missing', { overdue: undefined }],
    ['overdue is null', { overdue: null }],
    ['overdue is the string "true"', { overdue: 'true' }],
    ['overdue is 1', { overdue: 1 }],
    ['overdue is true and deadline is null', { overdue: true, deadline: null }],
    ['archivedWithProject is missing', { archivedWithProject: undefined }],
    ['archivedWithProject is null', { archivedWithProject: null }],
    ['archivedWithProject is the string "true"', { archivedWithProject: 'true' }],
    ['archivedWithProject is 1', { archivedWithProject: 1 }],
  ])(
    'returns unexpected, never a default false, for a 200 whose %s (AC-4)',
    async (_name, patch) => {
      reply({ ...apiBody, ...patch });

      expect(await getGoal(ID)).toMatchObject(unexpected);
    },
  );

  it.each([true, false])(
    'returns archivedWithProject %s as sent from a 200 (AC-4)',
    async (archivedWithProject) => {
      reply({ ...apiBody, archivedWithProject });

      expect(await getGoal(ID)).toMatchObject({ ok: true, data: { archivedWithProject } });
    },
  );

  it.each([
    ['a null deadline', { deadline: null }],
    ['a null description', { description: null }],
    ['a completed status', { status: 'completed' }],
    ['an archived Goal', { archived: true }],
    ['progress 0', { progress: 0 }],
    ['progress 100', { progress: 100 }],
    ['priority P3', { priority: 'P3' }],
  ])('keeps %s as is (AC-1)', async (_name, patch) => {
    reply({ ...apiBody, ...patch });

    expect(await getGoal(ID)).toEqual({ ok: true, data: { ...goal, ...patch } });
  });

  it('keeps an archived Project flag (AC-1)', async () => {
    reply({ ...apiBody, project: { id: 'p-1', name: 'Health Plan', archived: true } });

    expect(await getGoal(ID)).toMatchObject({ ok: true, data: { project: { archived: true } } });
  });

  it.each([
    ['progress is 101', { progress: 101 }],
    ['progress is -1', { progress: -1 }],
    ['progress is a fraction', { progress: 50.5 }],
    ['progress is a string', { progress: '50' }],
    ['deadline is 2026-1-5', { deadline: '2026-1-5' }],
    ['deadline is a timestamp', { deadline: '2026-11-23T00:00:00Z' }],
    ['deadline is missing', { deadline: undefined }],
    ['project is missing', { project: undefined }],
    ['project is null', { project: null }],
    ['project name is missing', { project: { id: 'p-1', archived: false } }],
    ['project archived is a string', { project: { id: 'p-1', name: 'x', archived: 'no' } }],
    ['version is missing (AC-3)', { version: undefined }],
    ['version is 0 (AC-3)', { version: 0 }],
    ['version is a fraction (AC-3)', { version: 1.5 }],
    ['version is a string (AC-3)', { version: '4' }],
    ['priority is P4', { priority: 'P4' }],
    ['status is archived', { status: 'archived' }],
    ['status is missing', { status: undefined }],
    ['archived is a string', { archived: 'false' }],
    ['name is null', { name: null }],
    ['id is a number', { id: 7 }],
    ['description is a number', { description: 5 }],
  ])('returns unexpected for a 200 whose %s (AC-4)', async (_name, patch) => {
    reply({ ...apiBody, ...patch });

    expect(await getGoal(ID)).toMatchObject(unexpected);
  });

  it.each([
    ['a non-JSON body', () => new Response('<html>', { status: 200 })],
    ['a JSON array', () => new Response('[]', { status: 200 })],
    ['a JSON null', () => new Response('null', { status: 200 })],
  ])('returns unexpected for a 200 with %s (AC-4)', async (_name, make) => {
    fetchMock.mockResolvedValue(make());

    expect(await getGoal(ID)).toMatchObject(unexpected);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [403, 'forbidden'],
    [404, 'goal_not_found'],
  ])('maps a %i %s and does not retry (AC-4)', async (status, code) => {
    reply({ code }, status);

    expect(await getGoal(ID)).toEqual({ ok: false, status, error: { code } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('maps a 400 validation_failed on id (AC-4)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { id: ['is_uuid'] } }, 400);

    expect(await getGoal('not-a-uuid')).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { id: ['is_uuid'] } },
    });
  });

  it.each([
    ['400 on another field', 400, { code: 'validation_failed', fieldErrors: { name: ['x'] } }],
    ['404 route_not_found', 404, { code: 'route_not_found' }],
    ['404 project_not_found', 404, { code: 'project_not_found' }],
    ['403 goal_not_found', 403, { code: 'goal_not_found' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal_error' }],
  ])('returns unexpected for %s (AC-4)', async (_name, status, body) => {
    reply(body, status);

    expect(await getGoal(ID)).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-4)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await getGoal(ID)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns unexpected for a TimeoutError (AC-4)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await getGoal(ID)).toMatchObject(unexpected);
  });

  it.each([
    ['a 200', () => reply(apiBody)],
    ['a 404', () => reply({ code: 'goal_not_found' }, 404)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AGENTS.md section 7)', async (_name, arrange) => {
    arrange();

    await getGoal(ID);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('isGoalReadBody', () => {
  it.each([
    ['overdue false', { overdue: false }, true],
    ['overdue true with a deadline', { overdue: true }, true],
    ['overdue false without a deadline', { overdue: false, deadline: null }, true],
    ['no overdue', { overdue: undefined }, false],
    ['overdue true without a deadline', { overdue: true, deadline: null }, false],
  ])('judges a body with %s (AC-4)', (_name, patch, expected) => {
    expect(isGoalReadBody({ ...goal, ...patch })).toBe(expected);
  });
});

describe('isGoalReadBody archivedWithProject (AC-4)', () => {
  it.each([
    ['true', true],
    ['false', false],
  ])('accepts %s', (_name, archivedWithProject) => {
    expect(isGoalReadBody({ ...apiBody, archivedWithProject })).toBe(true);
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['the string "true"', 'true'],
    ['1', 1],
    ['0', 0],
  ])('rejects %s', (_name, archivedWithProject) => {
    expect(isGoalReadBody({ ...apiBody, archivedWithProject })).toBe(false);
  });
});
