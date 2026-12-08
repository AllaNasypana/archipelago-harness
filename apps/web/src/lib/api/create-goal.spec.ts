// @vitest-environment node
import { createGoal } from './create-goal';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const values = {
  name: 'Run',
  projectId: PROJECT_ID,
  priority: 'P1',
  description: 'Notes',
  deadline: '2026-06-15',
} as const;
const goalDto = {
  id: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  projectId: PROJECT_ID,
  name: 'Run',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: '2026-06-15',
  version: 1,
  createdAt: '2026-12-03T10:00:00.000Z',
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

const reply = (body: unknown, status: number) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const lastCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('createGoal request (AC-7)', () => {
  it('sends one POST with the Bearer token, JSON headers, no store and a timeout (AC-7)', async () => {
    reply(goalDto, 201);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await createGoal(values);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe('http://localhost:3001/api/v1/goals');
    expect(init.method).toBe('POST');
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('cookie')).toBe(false);
  });

  it('sends exactly the five keys, even if the caller object carries another (AC-7)', async () => {
    reply(goalDto, 201);

    await createGoal({ ...values, workspaceId: 'w-1' } as unknown as typeof values);

    expect(JSON.parse(lastCall()[1].body as string)).toEqual(values);
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api (AC-7)', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await createGoal(values)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('createGoal answers (AC-7)', () => {
  it('returns only id, projectId and name of a 201 (AC-7)', async () => {
    reply(goalDto, 201);

    expect(await createGoal(values)).toEqual({
      ok: true,
      data: { id: goalDto.id, projectId: PROJECT_ID, name: 'Run' },
    });
  });

  it.each([
    ['no id', { projectId: PROJECT_ID, name: 'Run' }],
    ['no projectId', { id: 'g1', name: 'Run' }],
    ['no name', { id: 'g1', projectId: PROJECT_ID }],
    ['a numeric id', { id: 7, projectId: PROJECT_ID, name: 'Run' }],
    ['a non-object body', 'created'],
  ])('returns unexpected for a 201 with %s (AC-7)', async (_name, body) => {
    reply(body, 201);

    expect(await createGoal(values)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 201 with an unreadable body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await createGoal(values)).toMatchObject(unexpected);
  });

  it('maps a 400 validation_failed within the five fields, with fieldErrors (AC-7)', async () => {
    reply(
      {
        code: 'validation_failed',
        fieldErrors: { projectId: ['is_uuid'], deadline: ['calendar_date'] },
      },
      400,
    );

    expect(await createGoal(values)).toEqual({
      ok: false,
      status: 400,
      error: {
        code: 'validation_failed',
        fieldErrors: { projectId: ['is_uuid'], deadline: ['calendar_date'] },
      },
    });
  });

  it('returns unexpected for a 400 naming a field outside the five (AC-7)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { workspaceId: ['is_uuid'] } }, 400);

    expect(await createGoal(values)).toMatchObject(unexpected);
  });

  it('maps a 409 goal_name_taken to a 409 failure whose fieldErrors.name carries the code (AC-7)', async () => {
    reply({ code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } }, 409);

    expect(await createGoal(values)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } },
    });
  });

  it('adds fieldErrors.name when the api sent a goal_name_taken without it (AC-7)', async () => {
    reply({ code: 'goal_name_taken' }, 409);

    expect(await createGoal(values)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } },
    });
  });

  it('maps a 409 project_archived without fieldErrors (AC-7)', async () => {
    reply({ code: 'project_archived' }, 409);

    expect(await createGoal(values)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'project_archived' },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-7)',
    async (code) => {
      reply({ code }, 401);

      expect(await createGoal(values)).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it.each([
    ['409 with another code', 409, { code: 'other' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'project_not_found' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal_error' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-7)', async (_name, status, body) => {
    reply(body, status);

    expect(await createGoal(values)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-7)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await createGoal(values)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 201', () => reply(goalDto, 201)],
    ['a 409', () => reply({ code: 'goal_name_taken' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AC-7)', async (_name, arrange) => {
    arrange();

    await createGoal(values);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('createGoal goal_deadline_before_today (US-04-21-web AC-4)', () => {
  it('maps a 422 with the code to a failure whose fieldErrors.deadline carries it (AC-4)', async () => {
    reply(
      {
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      },
      422,
    );

    expect(await createGoal(values)).toEqual({
      ok: false,
      status: 422,
      error: {
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      },
    });
  });

  it('adds fieldErrors.deadline when the api sent the code without it (AC-4)', async () => {
    reply({ code: 'goal_deadline_before_today' }, 422);

    expect(await createGoal(values)).toEqual({
      ok: false,
      status: 422,
      error: {
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      },
    });
  });

  it('returns unexpected for a 422 with another code (AC-4)', async () => {
    reply({ code: 'other' }, 422);

    expect(await createGoal(values)).toMatchObject(unexpected);
  });
});
