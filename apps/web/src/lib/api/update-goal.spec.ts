// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { updateGoal } from './update-goal';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const body = {
  name: 'Health',
  priority: 'P1',
  description: 'Notes',
  deadline: '2026-06-15',
  version: 3,
} as const;
const goalDto = {
  id: ID,
  name: 'Health',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: '2026-06-15',
  version: 4,
  createdAt: '2026-11-26T10:00:00.000Z',
  projectId: 'p-1',
  project: { id: 'p-1', name: 'Health Plan', archived: false },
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

describe('updateGoal request (AC-2)', () => {
  it('sends one PATCH with the Bearer token, JSON headers, no store and a timeout', async () => {
    reply(goalDto, 200);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await updateGoal(ID, body);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}`);
    expect(init.method).toBe('PATCH');
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('cookie')).toBe(false);
  });

  it('encodes the id in the URL path', async () => {
    reply(goalDto, 200);

    await updateGoal('a/b?c#d', body);

    expect(lastCall()[0]).toBe('http://localhost:3001/api/v1/goals/a%2Fb%3Fc%23d');
  });

  it('sends exactly name, description, priority, deadline and version, even if the caller carries more', async () => {
    reply(goalDto, 200);

    await updateGoal(ID, {
      ...body,
      projectId: 'p-2',
      status: 'completed',
      progress: 90,
    } as typeof body);

    expect(JSON.parse(lastCall()[1].body as string)).toEqual(body);
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await updateGoal(ID, body)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('updateGoal answers (AC-2, AC-3, AC-4)', () => {
  it('returns only the id of a 200 (AC-2)', async () => {
    reply(goalDto, 200);

    expect(await updateGoal(ID, body)).toEqual({ ok: true, data: { id: ID } });
  });

  it.each([
    ['no id', { ...goalDto, id: undefined }],
    ['no version', { ...goalDto, version: undefined }],
    ['no project', { ...goalDto, project: undefined }],
    ['a fractional version', { ...goalDto, version: 1.5 }],
    ['a zero version', { ...goalDto, version: 0 }],
    ['an unknown priority', { ...goalDto, priority: 'P9' }],
    ['a non-object body', 'updated'],
  ])('returns unexpected for a 200 with %s', async (_name, value) => {
    reply(value, 200);

    expect(await updateGoal(ID, body)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 200 with an unreadable body', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await updateGoal(ID, body)).toMatchObject(unexpected);
  });

  it.each([
    ['name', { name: ['min_length'] }],
    ['priority', { priority: ['is_in'] }],
    ['description', { description: ['max_length'] }],
    ['deadline', { deadline: ['calendar_date'] }],
  ])('maps a 400 validation_failed on %s within the four form fields (AC-2)', async (_n, fe) => {
    reply({ code: 'validation_failed', fieldErrors: fe }, 400);

    expect(await updateGoal(ID, body)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: fe },
    });
  });

  it.each([
    ['id', { id: ['uuid'] }],
    ['version', { version: ['min'] }],
    ['projectId', { projectId: ['is_uuid'] }],
  ])('returns unexpected for a 400 on %s (AC-2)', async (_name, fieldErrors) => {
    reply({ code: 'validation_failed', fieldErrors }, 400);

    expect(await updateGoal(ID, body)).toMatchObject(unexpected);
  });

  it('maps a 409 goal_name_taken to a failure whose fieldErrors.name carries the code (AC-2)', async () => {
    reply({ code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } }, 409);

    expect(await updateGoal(ID, body)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } },
    });
  });

  it.each(['stale_write', 'project_archived', 'goal_archived'])(
    'passes a 409 %s through (AC-3, AC-4)',
    async (code) => {
      reply({ code }, 409);

      expect(await updateGoal(ID, body)).toEqual({ ok: false, status: 409, error: { code } });
    },
  );

  it.each(['session_invalid', 'session_expired'])('passes a 401 %s through', async (code) => {
    reply({ code }, 401);

    expect(await updateGoal(ID, body)).toEqual({ ok: false, status: 401, error: { code } });
  });

  it.each([
    ['409 with another code', 409, { code: 'other' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'goal_not_found' }],
    ['400 with another code', 400, { code: 'bad_request' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-2)', async (_name, status, value) => {
    reply(value, status);

    expect(await updateGoal(ID, body)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-2)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await updateGoal(ID, body)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(goalDto, 200)],
    ['a 409', () => reply({ code: 'stale_write' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s', async (_name, arrange) => {
    arrange();

    await updateGoal(ID, body);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('updateGoal goal_deadline_before_today (US-04-21-web AC-4)', () => {
  it('maps a 422 with the code to a failure whose fieldErrors.deadline carries it (AC-4)', async () => {
    reply(
      {
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      },
      422,
    );

    expect(await updateGoal(ID, body)).toEqual({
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

    expect(await updateGoal(ID, body)).toEqual({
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

    expect(await updateGoal(ID, body)).toMatchObject(unexpected);
  });

  it('still passes a 409 stale_write through unchanged (AC-4)', async () => {
    reply({ code: 'stale_write' }, 409);

    expect(await updateGoal(ID, body)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'stale_write' },
    });
  });
});
