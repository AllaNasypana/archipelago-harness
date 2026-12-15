// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listContributionPage } from './list-contributions';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const apiItem = (n: number, extra: object = {}) => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 150,
  note: 'Morning run',
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: true, extra: 'dropped' },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 4,
  weekFinalized: false,
  extra: 'dropped',
  ...extra,
});
const trimmed = (n: number, extra: object = {}) => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 150,
  note: 'Morning run',
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: true },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 4,
  weekFinalized: false,
  ...extra,
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const urlOf = (call = 0) => new URL((fetchMock.mock.calls[call] as [string])[0]);
const initOf = (call = 0) => (fetchMock.mock.calls[call] as [string, RequestInit])[1];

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

describe('listContributionPage request (AC-7)', () => {
  it('sends GET /api/v1/contributions with limit=25 and no cursor on the first read, once (AC-7)', async () => {
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    await listContributionPage({});

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf().origin + urlOf().pathname).toBe('http://localhost:3001/api/v1/contributions');
    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ limit: '25' });
    expect(initOf().method).toBe('GET');
  });

  it('sends the cursor next to limit=25 (AC-7)', async () => {
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    await listContributionPage({ cursor: 'a b/c=?' });

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ limit: '25', cursor: 'a b/c=?' });
  });

  it('sends the present filters next to limit=25, and no key for an absent one (US-04-09-web AC-7f)', async () => {
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    await listContributionPage({ from: '2026-12-01', goalId: 'g-1' });

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({
      limit: '25',
      from: '2026-12-01',
      goalId: 'g-1',
    });
  });

  it('sends all four filters and the cursor together (US-04-09-web AC-7f)', async () => {
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    await listContributionPage({
      cursor: 'C1',
      from: '2026-12-01',
      to: '2026-12-09',
      projectId: 'p-1',
      goalId: 'g-1',
    });

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({
      limit: '25',
      cursor: 'C1',
      from: '2026-12-01',
      to: '2026-12-09',
      projectId: 'p-1',
      goalId: 'g-1',
    });
  });

  it('sends the Bearer token only, no-store and a timeout signal, and no X-Client-Ip (AC-7)', async () => {
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    await listContributionPage({});

    const init = initOf();
    expect(Object.fromEntries(new Headers(init.headers))).toEqual({
      authorization: 'Bearer ACCESS',
    });
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('passes a token failure through without calling the api (AC-7)', async () => {
    const failure = { ok: false, status: 401, error: { code: 'session_missing' } } as const;
    liveToken.mockResolvedValue(failure);

    await expect(listContributionPage({})).resolves.toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('listContributionPage answers (AC-7)', () => {
  it('trims every row to the fields the page uses: version and both archived flags and the Project id kept, no extras (US-04-07-web AC-1, AC-3, AC-7, US-04-14-web AC-2, AC-3, AC-4)', async () => {
    fetchMock.mockResolvedValue(json({ items: [apiItem(1), apiItem(2)], nextCursor: 'C1' }));

    const result = await listContributionPage({});

    expect(result).toEqual({
      ok: true,
      data: { items: [trimmed(1), trimmed(2)], nextCursor: 'C1' },
    });
  });

  it('keeps a null note and a finalized flag, and the API order (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      json({
        items: [apiItem(2, { note: null, weekFinalized: true }), apiItem(1)],
        nextCursor: null,
      }),
    );

    const result = await listContributionPage({});

    expect(result).toEqual({
      ok: true,
      data: {
        items: [trimmed(2, { note: null, weekFinalized: true }), trimmed(1)],
        nextCursor: null,
      },
    });
  });

  it.each([
    ['a non-object body', 'x'],
    ['no items', { nextCursor: null }],
    ['a bad nextCursor', { items: [], nextCursor: 1 }],
    ['an item with no goal', { items: [apiItem(1, { goal: undefined })], nextCursor: null }],
    ['an item with no project', { items: [apiItem(1, { project: null })], nextCursor: null }],
    ['a text duration', { items: [apiItem(1, { durationMinutes: '5' })], nextCursor: null }],
    ['an item with no version', { items: [apiItem(1, { version: undefined })], nextCursor: null }],
    ['a text version', { items: [apiItem(1, { version: '4' })], nextCursor: null }],
    [
      'an item with no Goal archived flag',
      { items: [apiItem(1, { goal: { id: 'g-1', name: 'Goal 1' } })], nextCursor: null },
    ],
    [
      'a non-boolean Goal archived flag',
      {
        items: [apiItem(1, { goal: { id: 'g-1', name: 'Goal 1', archived: 'no' } })],
        nextCursor: null,
      },
    ],
    [
      'an item with no Goal completed flag (US-05-17-web AC-6)',
      {
        items: [apiItem(1, { goal: { id: 'g-1', name: 'Goal 1', archived: false } })],
        nextCursor: null,
      },
    ],
    [
      'a non-boolean Goal completed flag (US-05-17-web AC-6)',
      {
        items: [
          apiItem(1, { goal: { id: 'g-1', name: 'Goal 1', archived: false, completed: 'no' } }),
        ],
        nextCursor: null,
      },
    ],
    [
      'an item with no Project archived flag',
      { items: [apiItem(1, { project: { id: 'p-1', name: 'Health Plan' } })], nextCursor: null },
    ],
    [
      'a non-boolean weekFinalized',
      { items: [apiItem(1, { weekFinalized: 'no' })], nextCursor: null },
    ],
    [
      'an item with no Project id (US-04-14-web AC-2)',
      {
        items: [apiItem(1, { project: { name: 'Health Plan', archived: false } })],
        nextCursor: null,
      },
    ],
    [
      'a non-string Project id (US-04-14-web AC-2)',
      {
        items: [apiItem(1, { project: { id: 7, name: 'Health Plan', archived: false } })],
        nextCursor: null,
      },
    ],
  ])('returns unexpected for %s (AC-7)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    await expect(listContributionPage({})).resolves.toEqual(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(listContributionPage({})).resolves.toEqual(unexpected);
  });

  it('answers a 400 on the cursor as an expected validation failure (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } }, 400),
    );

    await expect(listContributionPage({ cursor: 'bad' })).resolves.toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
    });
  });

  it('treats a 400 on any other field (limit) as unexpected (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { limit: ['max'] } }, 400),
    );

    await expect(listContributionPage({})).resolves.toEqual(unexpected);
  });

  it.each([
    ['from', 'calendar_date'],
    ['to', 'calendar_date'],
    ['projectId', 'is_uuid'],
    ['goalId', 'is_uuid'],
    ['from', 'date_range_order'],
  ])(
    'answers a 400 on %s (%s) as an expected validation failure (US-04-09-web AC-7f, C7)',
    async (field, code) => {
      fetchMock.mockResolvedValue(
        json({ code: 'validation_failed', fieldErrors: { [field]: [code] } }, 400),
      );

      await expect(listContributionPage({})).resolves.toEqual({
        ok: false,
        status: 400,
        error: { code: 'validation_failed', fieldErrors: { [field]: [code] } },
      });
    },
  );

  it.each(['session_invalid', 'session_expired'])(
    'maps a 401 %s to that failure (AC-7)',
    async (code) => {
      fetchMock.mockResolvedValue(json({ code }, 401));

      await expect(listContributionPage({})).resolves.toEqual({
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
  ])('returns unexpected for %s, never throws and never retries (AC-7)', async (_name, arrange) => {
    arrange();

    await expect(listContributionPage({})).resolves.toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-7)', async () => {
    fetchMock.mockResolvedValueOnce(json({ items: [apiItem(1)], nextCursor: null }));
    await listContributionPage({});
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await listContributionPage({});

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('listContributionPage size (US-04-11-web AC-7)', () => {
  it('sends limit=5 with goalId and to and no cursor when asked for five (AC-7)', async () => {
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    await listContributionPage({ goalId: 'g-1', to: '2026-11-28' }, 5);

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({
      limit: '5',
      goalId: 'g-1',
      to: '2026-11-28',
    });
  });
});
