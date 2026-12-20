import { IMPACT_WEEKS } from '@/test/fixtures/goal-impact';
import { getGoalImpact } from './get-goal-impact';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const run = (kind: 'archive' | 'completion' = 'completion', goalId = 'g-1') =>
  getGoalImpact(goalId, kind, redirectIfEnded);

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getGoalImpact request (US-06-21-web AC-1, AC-2)', () => {
  it.each([
    ['archive', '/api/focus/impact/goal-archive/g-1'],
    ['completion', '/api/focus/impact/goal-completion/g-1'],
  ] as const)('GETs the same-origin %s route once (AC-1, AC-2)', async (kind, path) => {
    reply(200, { weeks: [], staysInCurrentWeek: false });

    await run(kind);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(url).toBe(path);
    expect(init?.method ?? 'GET').toBe('GET');
  });

  it.each(['archive', 'completion'] as const)(
    'encodes the Goal id in the %s path (AC-1, AC-2)',
    async (kind) => {
      reply(200, { weeks: [], staysInCurrentWeek: false });

      await run(kind, 'a b/c?d');

      expect((fetchMock.mock.calls[0] as [string])[0]).toContain('/a%20b%2Fc%3Fd');
    },
  );
});

describe('getGoalImpact outcomes (AC-1, AC-2, AC-4)', () => {
  it('maps a completion 200 to its Weeks and staysInCurrentWeek (AC-2)', async () => {
    reply(200, { weeks: IMPACT_WEEKS.slice(0, 2), staysInCurrentWeek: true });

    await expect(run('completion')).resolves.toEqual({
      kind: 'impact',
      impact: { weeks: IMPACT_WEEKS.slice(0, 2), staysInCurrentWeek: true },
    });
  });

  it('maps an archive 200 to its Weeks and never stays in the current week (AC-1)', async () => {
    reply(200, { weeks: IMPACT_WEEKS.slice(0, 3) });

    await expect(run('archive')).resolves.toEqual({
      kind: 'impact',
      impact: { weeks: IMPACT_WEEKS.slice(0, 3), staysInCurrentWeek: false },
    });
  });

  it('keeps an empty list of Weeks (AC-1, AC-2)', async () => {
    reply(200, { weeks: [] });
    await expect(run('archive')).resolves.toEqual({
      kind: 'impact',
      impact: { weeks: [], staysInCurrentWeek: false },
    });

    reply(200, { weeks: [], staysInCurrentWeek: false });
    await expect(run('completion')).resolves.toEqual({
      kind: 'impact',
      impact: { weeks: [], staysInCurrentWeek: false },
    });
  });

  it.each([
    ['not an object', 'x'],
    ['no weeks', {}],
    ['weeks that is no array', { weeks: 'x' }],
    ['a null week', { weeks: [null] }],
    ['a week with no weekEnd', { weeks: [{ weekStart: '2026-11-23' }] }],
    ['a week with a numeric weekStart', { weeks: [{ weekStart: 1, weekEnd: '2026-11-29' }] }],
    [
      'a week whose weekEnd is not a date shape',
      { weeks: [{ weekStart: '2026-11-23', weekEnd: '29 Nov' }] },
    ],
  ])('is failed for an archive 200 with %s (AC-4)', async (_name, body) => {
    reply(200, body);

    await expect(run('archive')).resolves.toEqual({ kind: 'failed' });
  });

  it.each([
    ['no staysInCurrentWeek', { weeks: [] }],
    ['a text staysInCurrentWeek', { weeks: [], staysInCurrentWeek: 'true' }],
    ['weeks that is null', { weeks: null, staysInCurrentWeek: false }],
    ['a bad week', { weeks: [{ weekStart: '2026-11-23', weekEnd: 5 }], staysInCurrentWeek: false }],
  ])('is failed for a completion 200 with %s (AC-4)', async (_name, body) => {
    reply(200, body);

    await expect(run('completion')).resolves.toEqual({ kind: 'failed' });
  });

  it.each(['archive', 'completion'] as const)(
    'is session_ended for a 401 the handler accepts, on the %s read (AC-4)',
    async (kind) => {
      reply(401, { code: 'session_expired' });
      redirectIfEnded.mockReturnValue(true);

      await expect(run(kind)).resolves.toEqual({ kind: 'session_ended' });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
    },
  );

  it.each([
    ['a 401 the handler refuses', 401, { code: 'other' }],
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 403', 403, { code: 'forbidden' }],
    ['a 404', 404, { code: 'goal_not_found' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 with no body', 500, undefined],
  ])('is failed for %s, without a retry (AC-4)', async (_name, status, body) => {
    reply(status, body);

    await expect(run()).resolves.toEqual({ kind: 'failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is failed, not a rejection, when fetch rejects or the body is not JSON (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    await expect(run()).resolves.toEqual({ kind: 'failed' });

    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));
    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });
});
