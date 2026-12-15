// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { updateContribution } from './update-contribution';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const body = { date: '2026-12-03', durationMinutes: 90, note: 'Ran', version: 3 } as const;
const dto = {
  id: ID,
  date: '2026-12-03',
  durationMinutes: 90,
  note: 'Ran',
  goalId: 'g-1',
  projectId: 'p-1',
  version: 4,
  weekStart: '2026-11-30',
  weekEnd: '2026-12-06',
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

describe('updateContribution request (US-04-07-web AC-3)', () => {
  it('sends one PATCH with the Bearer token, JSON headers, no store and a timeout (AC-3)', async () => {
    reply(dto, 200);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await updateContribution(ID, body);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe(`http://localhost:3001/api/v1/contributions/${ID}`);
    expect(init.method).toBe('PATCH');
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('cookie')).toBe(false);
  });

  it('encodes the id in the URL path (AC-3)', async () => {
    reply(dto, 200);

    await updateContribution('a/b?c#d', body);

    expect(lastCall()[0]).toBe('http://localhost:3001/api/v1/contributions/a%2Fb%3Fc%23d');
  });

  it('sends exactly date, durationMinutes, note and version, even if the caller carries more (AC-3)', async () => {
    reply(dto, 200);

    await updateContribution(ID, {
      ...body,
      goalId: 'g-2',
      requestId: 'r-1',
    } as unknown as typeof body);

    expect(JSON.parse(lastCall()[1].body as string)).toEqual(body);
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api (AC-3)', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await updateContribution(ID, body)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('updateContribution answers (US-04-07-web AC-3, AC-4)', () => {
  it('returns only the id of a 200 (AC-3)', async () => {
    reply(dto, 200);

    expect(await updateContribution(ID, body)).toEqual({ ok: true, data: { id: ID } });
  });

  it.each([
    ['no id', { ...dto, id: undefined }],
    ['a numeric id', { ...dto, id: 7 }],
    ['a non-object body', 'updated'],
  ])('returns unexpected for a 200 with %s (AC-3)', async (_name, value) => {
    reply(value, 200);

    expect(await updateContribution(ID, body)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 200 with an unreadable body (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await updateContribution(ID, body)).toMatchObject(unexpected);
  });

  it.each([
    [409, 'week_finalized'],
    [422, 'goal_not_active_on_date'],
    [422, 'date_in_future'],
  ])(
    'maps a %d %s to a failure whose fieldErrors.date carries the code, sent or not (AC-4)',
    async (status, code) => {
      const failure = { ok: false, status, error: { code, fieldErrors: { date: [code] } } };

      reply({ code }, status);
      expect(await updateContribution(ID, body)).toEqual(failure);
      reply({ code, fieldErrors: { date: [code] } }, status);
      expect(await updateContribution(ID, body)).toEqual(failure);
    },
  );

  it.each([
    ['date', { date: ['calendar_date'] }, { date: ['calendar_date'] }],
    ['note', { note: ['max_length'] }, { note: ['max_length'] }],
    ['durationMinutes', { durationMinutes: ['min'] }, { durationMinutes: ['duration_range'] }],
  ])('maps a 400 validation_failed on %s to the form code (AC-4)', async (_name, sent, mapped) => {
    reply({ code: 'validation_failed', fieldErrors: sent }, 400);

    expect(await updateContribution(ID, body)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: mapped },
    });
  });

  it.each([
    ['version', { version: ['min'] }],
    ['goalId', { goalId: ['is_uuid'] }],
    ['id', { id: ['uuid'] }],
  ])('returns unexpected for a 400 on %s (AC-4)', async (_name, fieldErrors) => {
    reply({ code: 'validation_failed', fieldErrors }, 400);

    expect(await updateContribution(ID, body)).toMatchObject(unexpected);
  });

  it.each([
    [409, 'stale_write'],
    [404, 'contribution_not_found'],
    [409, 'goal_archived'],
    [409, 'project_archived'],
    [409, 'goal_completed'],
    [403, 'forbidden'],
  ])(
    'passes a %d %s through with that code and no field (AC-4; US-05-17-web AC-6)',
    async (status, code) => {
      reply({ code }, status);

      expect(await updateContribution(ID, body)).toEqual({ ok: false, status, error: { code } });
    },
  );

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-4)',
    async (code) => {
      reply({ code }, 401);

      expect(await updateContribution(ID, body)).toEqual({
        ok: false,
        status: 401,
        error: { code },
      });
    },
  );

  it.each([
    ['409 with another code', 409, { code: 'other' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['404 with another code', 404, { code: 'goal_not_found' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-4)', async (_name, status, value) => {
    reply(value, status);

    expect(await updateContribution(ID, body)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-4)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await updateContribution(ID, body)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(dto, 200)],
    ['a 409', () => reply({ code: 'stale_write' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AGENTS.md §7)', async (_name, arrange) => {
    arrange();

    await updateContribution(ID, body);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
