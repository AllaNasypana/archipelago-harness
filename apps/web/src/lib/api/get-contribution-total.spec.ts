// @vitest-environment node
import { getContributionTotal } from './get-contribution-total';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const nestBody = { from: '2026-11-23', to: '2026-11-29', totalMinutes: 150, count: 3 };
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const urlOf = () => new URL((fetchMock.mock.calls[0] as [string])[0]);
const initOf = () => (fetchMock.mock.calls[0] as [string, RequestInit])[1];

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

describe('getContributionTotal adapter request (US-04-06-web AC-2)', () => {
  it('sends GET /api/v1/contributions/total with no key for no filter, once (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getContributionTotal({});

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf().origin + urlOf().pathname).toBe(
      'http://localhost:3001/api/v1/contributions/total',
    );
    expect([...urlOf().searchParams]).toEqual([]);
    expect(initOf().method).toBe('GET');
  });

  it('sends only the four present filters, never limit or cursor (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));
    const query = { from: '2026-11-09', to: '2026-11-28', projectId: 'p-1', goalId: 'g-1' };

    await getContributionTotal(query);

    expect(Object.fromEntries(urlOf().searchParams)).toEqual(query);
  });

  it('sends excludeId after the four filters when given, never limit or cursor (AC-6)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));
    const query = {
      from: '2026-11-09',
      to: '2026-11-28',
      projectId: 'p-1',
      goalId: 'g-1',
      excludeId: 'e-1',
    };

    await getContributionTotal(query);

    expect(Object.fromEntries(urlOf().searchParams)).toEqual(query);
    expect([...urlOf().searchParams.keys()].at(-1)).toBe('excludeId');
  });

  it('sends excludeId alone with a day, and no excludeId key when absent (AC-6)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getContributionTotal({ from: '2026-11-10', to: '2026-11-10', excludeId: 'e-1' });
    await getContributionTotal({ from: '2026-11-10', to: '2026-11-10' });

    const first = new URL((fetchMock.mock.calls[0] as [string])[0]);
    const second = new URL((fetchMock.mock.calls[1] as [string])[0]);
    expect(Object.fromEntries(first.searchParams)).toEqual({
      from: '2026-11-10',
      to: '2026-11-10',
      excludeId: 'e-1',
    });
    expect(second.searchParams.has('excludeId')).toBe(false);
  });

  it('sends no key for an absent filter (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getContributionTotal({ to: '2026-11-28' });

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ to: '2026-11-28' });
  });

  it('sends the Bearer token only, no-store and a timeout signal (AC-5)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getContributionTotal({});

    const init = initOf();
    expect(Object.fromEntries(new Headers(init.headers))).toEqual({
      authorization: 'Bearer ACCESS',
    });
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('passes a token failure through without calling the api (AC-5)', async () => {
    const failure = { ok: false, status: 401, error: { code: 'session_missing' } } as const;
    liveToken.mockResolvedValue(failure);

    await expect(getContributionTotal({})).resolves.toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getContributionTotal adapter answers (US-04-06-web AC-1, AC-5)', () => {
  it('keeps totalMinutes and count and drops the echoed range (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await expect(getContributionTotal({})).resolves.toEqual({
      ok: true,
      data: { totalMinutes: 150, count: 3 },
    });
  });

  it('keeps a zero total (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      json({ ...nestBody, from: null, to: null, totalMinutes: 0, count: 0 }),
    );

    await expect(getContributionTotal({})).resolves.toEqual({
      ok: true,
      data: { totalMinutes: 0, count: 0 },
    });
  });

  it.each([
    ['a non-object body', 'x'],
    ['a text total', { ...nestBody, totalMinutes: '150' }],
    ['a text count', { ...nestBody, count: '3' }],
    ['no count', { from: null, to: null, totalMinutes: 150 }],
  ])('returns unexpected for %s (AC-5)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    await expect(getContributionTotal({})).resolves.toEqual(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(getContributionTotal({})).resolves.toEqual(unexpected);
  });

  it.each([
    ['from', 'calendar_date'],
    ['to', 'calendar_date'],
    ['projectId', 'is_uuid'],
    ['goalId', 'is_uuid'],
    ['from', 'date_range_order'],
  ])('answers a 400 on %s (%s) as an expected validation failure (AC-5)', async (field, code) => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { [field]: [code] } }, 400),
    );

    await expect(getContributionTotal({})).resolves.toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { [field]: [code] } },
    });
  });

  it.each(['limit', 'cursor', 'excludeId'])(
    'treats a 400 on %s as unexpected (AC-2, AC-5, AC-6)',
    async (field) => {
      fetchMock.mockResolvedValue(
        json({ code: 'validation_failed', fieldErrors: { [field]: ['x'] } }, 400),
      );

      await expect(getContributionTotal({})).resolves.toEqual(unexpected);
    },
  );

  it.each(['session_invalid', 'session_expired'])(
    'maps a 401 %s to that failure (AC-5)',
    async (code) => {
      fetchMock.mockResolvedValue(json({ code }, 401));

      await expect(getContributionTotal({})).resolves.toEqual({
        ok: false,
        status: 401,
        error: { code },
      });
    },
  );

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(json({ code: 'unexpected' }, 500))],
    ['a 403', () => fetchMock.mockResolvedValue(json({ code: 'forbidden' }, 403))],
    ['a rejection', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
  ])('returns unexpected for %s, never throws and never retries (AC-5)', async (_name, arrange) => {
    arrange();

    await expect(getContributionTotal({})).resolves.toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-5)', async () => {
    fetchMock.mockResolvedValueOnce(json(nestBody));
    await getContributionTotal({});
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await getContributionTotal({});

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
