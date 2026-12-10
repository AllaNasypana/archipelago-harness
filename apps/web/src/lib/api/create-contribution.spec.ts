// @vitest-environment node
import { createContribution } from './create-contribution';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const GOAL_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const values = {
  goalId: GOAL_ID,
  date: '2026-12-10',
  durationMinutes: 90,
  note: 'Ran',
  requestId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60',
} as const;
const stored = {
  id: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  date: '2026-12-10',
  durationMinutes: 90,
  note: 'Ran',
  goalId: GOAL_ID,
  projectId: 'p-1',
  version: 1,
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

describe('createContribution request (AC-3)', () => {
  it('sends one POST with the Bearer token, JSON headers, no store and a timeout (AC-3)', async () => {
    reply(stored, 201);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await createContribution(values);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe('http://localhost:3001/api/v1/contributions');
    expect(init.method).toBe('POST');
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('cookie')).toBe(false);
  });

  it('sends exactly the five keys, even if the caller object carries another (AC-3)', async () => {
    reply(stored, 201);

    await createContribution({ ...values, workspaceId: 'w-1' } as unknown as typeof values);

    expect(JSON.parse(lastCall()[1].body as string)).toEqual(values);
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api (AC-5)', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await createContribution(values)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('createContribution answers (AC-3, AC-4, AC-5)', () => {
  it.each([201, 200])(
    'returns the id, date, goalId and projectId of a %d, nothing else (D-04-24, US-04-19-web AC-6)',
    async (status) => {
      reply({ ...stored, date: '2026-12-09' }, status);

      expect(await createContribution(values)).toEqual({
        ok: true,
        data: {
          id: stored.id,
          date: '2026-12-09',
          goalId: stored.goalId,
          projectId: stored.projectId,
        },
      });
    },
  );

  it.each([
    ['no id', { date: '2026-12-10' }],
    ['a numeric id', { id: 7 }],
    ['no date', { ...stored, date: undefined }],
    ['no goalId', { ...stored, goalId: undefined }],
    ['a null projectId', { ...stored, projectId: null }],
    ['a numeric date', { ...stored, date: 20261210 }],
    ['a non-object body', 'created'],
  ])('returns unexpected for a 201 with %s (AC-3)', async (_name, body) => {
    reply(body, 201);

    expect(await createContribution(values)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 201 with an unreadable body (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await createContribution(values)).toMatchObject(unexpected);
  });

  it('maps a 400 validation_failed, durationMinutes codes to duration_range and goalId codes to goal_required (AC-2, AC-4)', async () => {
    reply(
      {
        code: 'validation_failed',
        fieldErrors: {
          durationMinutes: ['is_int', 'min'],
          goalId: ['is_uuid'],
          date: ['calendar_date'],
          note: ['max_length'],
        },
      },
      400,
    );

    expect(await createContribution(values)).toEqual({
      ok: false,
      status: 400,
      error: {
        code: 'validation_failed',
        fieldErrors: {
          durationMinutes: ['duration_range'],
          goalId: ['goal_required'],
          date: ['calendar_date'],
          note: ['max_length'],
        },
      },
    });
  });

  it('keeps a requestId error of a 400 as is (AC-4)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { requestId: ['is_uuid'] } }, 400);

    expect(await createContribution(values)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { requestId: ['is_uuid'] } },
    });
  });

  it('returns unexpected for a 400 naming a field outside the five (AC-4)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { workspaceId: ['is_uuid'] } }, 400);

    expect(await createContribution(values)).toMatchObject(unexpected);
  });

  it.each([
    [422, 'date_in_future'],
    [409, 'week_finalized'],
    [422, 'goal_not_active_on_date'],
  ])('maps a %d %s to the same status with fieldErrors.date (AC-4)', async (status, code) => {
    reply({ code }, status);

    expect(await createContribution(values)).toEqual({
      ok: false,
      status,
      error: { code, fieldErrors: { date: [code] } },
    });
  });

  it.each([
    [409, 'project_archived'],
    [409, 'goal_archived'],
    [409, 'goal_completed'],
    [404, 'goal_not_found'],
    [403, 'forbidden'],
  ])('maps a %d %s to the same status with fieldErrors.goalId (AC-4)', async (status, code) => {
    reply({ code }, status);

    expect(await createContribution(values)).toEqual({
      ok: false,
      status,
      error: { code, fieldErrors: { goalId: [code] } },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-5)',
    async (code) => {
      reply({ code }, 401);

      expect(await createContribution(values)).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it.each([
    ['a refusal code on another status', 422, { code: 'week_finalized' }],
    ['409 with another code', 409, { code: 'other' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal_error' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-4)', async (_name, status, body) => {
    reply(body, status);

    expect(await createContribution(values)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-4)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await createContribution(values)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 201', () => reply(stored, 201)],
    ['a 409', () => reply({ code: 'week_finalized' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AC-3)', async (_name, arrange) => {
    arrange();

    await createContribution(values);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
