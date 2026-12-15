// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { updateGoalProgress } from './update-goal-progress';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const body = { progress: 70, note: 'Long run', version: 3 };
const goalDto = {
  id: ID,
  name: 'Health',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 70,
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

describe('updateGoalProgress request (US-05-02-web AC-6)', () => {
  it('sends one PATCH to the progress path with the Bearer token, no store and a timeout', async () => {
    reply(goalDto, 200);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await updateGoalProgress(ID, body);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}/progress`);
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

    await updateGoalProgress('a/b?c#d', body);

    expect(lastCall()[0]).toBe('http://localhost:3001/api/v1/goals/a%2Fb%3Fc%23d/progress');
  });

  it('sends exactly progress, note and version, even if the caller carries more', async () => {
    reply(goalDto, 200);

    await updateGoalProgress(ID, { ...body, status: 'completed', projectId: 'p-2' } as typeof body);

    expect(JSON.parse(lastCall()[1].body as string)).toEqual(body);
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await updateGoalProgress(ID, body)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('updateGoalProgress field errors (US-05-06-web AC-6, C4)', () => {
  const failed = (fieldErrors: Record<string, string[]>) => ({
    ok: false,
    status: 400,
    error: { code: 'validation_failed', fieldErrors },
  });

  it.each(['is_int', 'min', 'max'])(
    'maps the api progress code %s to progress_range',
    async (code) => {
      reply({ code: 'validation_failed', fieldErrors: { progress: [code] } }, 400);

      expect(await updateGoalProgress(ID, body)).toEqual(failed({ progress: ['progress_range'] }));
    },
  );

  it('keeps the note codes as they are', async () => {
    reply({ code: 'validation_failed', fieldErrors: { note: ['max_length'] } }, 400);

    expect(await updateGoalProgress(ID, body)).toEqual(failed({ note: ['max_length'] }));
  });

  it('answers progress and note together', async () => {
    reply(
      {
        code: 'validation_failed',
        fieldErrors: { progress: ['min', 'is_int'], note: ['control_characters'] },
      },
      400,
    );

    expect(await updateGoalProgress(ID, body)).toEqual(
      failed({ progress: ['progress_range'], note: ['control_characters'] }),
    );
  });
});

describe('updateGoalProgress answers (US-05-02-web AC-4, AC-6, C1)', () => {
  it('returns only the id of a 200', async () => {
    reply(goalDto, 200);

    expect(await updateGoalProgress(ID, body)).toEqual({ ok: true, data: { id: ID } });
  });

  it.each([
    ['no id', { ...goalDto, id: undefined }],
    ['no version', { ...goalDto, version: undefined }],
    ['no project', { ...goalDto, project: undefined }],
    ['a zero version', { ...goalDto, version: 0 }],
    ['a non-object body', 'updated'],
  ])('returns unexpected for a 200 with %s', async (_name, value) => {
    reply(value, 200);

    expect(await updateGoalProgress(ID, body)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 200 with an unreadable body', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await updateGoalProgress(ID, body)).toMatchObject(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])('passes a 401 %s through', async (code) => {
    reply({ code }, 401);

    expect(await updateGoalProgress(ID, body)).toEqual({
      ok: false,
      status: 401,
      error: { code },
    });
  });

  it.each([
    [
      '400 validation_failed on another field',
      400,
      { code: 'validation_failed', fieldErrors: { version: ['min'] } },
    ],
    [
      '400 validation_failed on progress and another field',
      400,
      { code: 'validation_failed', fieldErrors: { progress: ['max'], version: ['min'] } },
    ],
    ['400 validation_failed without fieldErrors', 400, { code: 'validation_failed' }],
    ['400 with another code', 400, { code: 'bad_request' }],
    ['422 goal_progress_unchanged', 422, { code: 'goal_progress_unchanged' }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'goal_not_found' }],
    ['409 week_finalized', 409, { code: 'week_finalized' }],
    ['409 with an unknown code', 409, { code: 'something_else' }],
    ['422', 422, { code: 'progress_locked' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (US-05-03-web AC-7)', async (_name, status, value) => {
    reply(value, status);

    expect(await updateGoalProgress(ID, body)).toMatchObject(unexpected);
  });

  it.each(['stale_write', 'goal_completed', 'goal_archived', 'project_archived'])(
    'returns the 409 %s as is (US-05-03-web AC-1, AC-3)',
    async (code) => {
      reply({ code }, 409);

      expect(await updateGoalProgress(ID, body)).toMatchObject({
        ok: false,
        status: 409,
        error: { code },
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await updateGoalProgress(ID, body)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(goalDto, 200)],
    ['a 409', () => reply({ code: 'stale_write' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s', async (_name, arrange) => {
    arrange();

    await updateGoalProgress(ID, body);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
