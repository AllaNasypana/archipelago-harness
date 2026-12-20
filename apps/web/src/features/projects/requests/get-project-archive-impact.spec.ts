import { IMPACT_WEEKS } from '@/test/fixtures/goal-impact';
import { getProjectArchiveImpact } from './get-project-archive-impact';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const run = (projectId = 'p-1') => getProjectArchiveImpact(projectId, redirectIfEnded);

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getProjectArchiveImpact request (US-06-22-web AC-1)', () => {
  it('GETs the same-origin project-archive route once (AC-1)', async () => {
    reply(200, { goalCount: 0, weeks: [] });

    await run();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(url).toBe('/api/focus/impact/project-archive/p-1');
    expect(init?.method ?? 'GET').toBe('GET');
  });

  it('encodes the Project id in the path (AC-1)', async () => {
    reply(200, { goalCount: 0, weeks: [] });

    await run('a b/c?d');

    expect((fetchMock.mock.calls[0] as [string])[0]).toContain('/a%20b%2Fc%3Fd');
  });
});

describe('getProjectArchiveImpact outcomes (AC-1, AC-4)', () => {
  it('maps a 200 to its goalCount and Weeks in the api order (AC-1)', async () => {
    reply(200, { goalCount: 3, weeks: IMPACT_WEEKS.slice(0, 2) });

    await expect(run()).resolves.toEqual({
      kind: 'impact',
      impact: { goalCount: 3, weeks: IMPACT_WEEKS.slice(0, 2) },
    });
  });

  it('keeps zero Goals and an empty list of Weeks (AC-1)', async () => {
    reply(200, { goalCount: 0, weeks: [] });

    await expect(run()).resolves.toEqual({ kind: 'impact', impact: { goalCount: 0, weeks: [] } });
  });

  it.each([
    ['not an object', 'x'],
    ['no goalCount', { weeks: [] }],
    ['a negative goalCount', { goalCount: -1, weeks: [] }],
    ['a fractional goalCount', { goalCount: 1.5, weeks: [] }],
    ['a text goalCount', { goalCount: '3', weeks: [] }],
    ['no weeks', { goalCount: 1 }],
    ['weeks that is no array', { goalCount: 1, weeks: 'x' }],
    ['a null week', { goalCount: 1, weeks: [null] }],
    ['a week with no weekEnd', { goalCount: 1, weeks: [{ weekStart: '2026-11-23' }] }],
    [
      'a week whose weekEnd is not a date shape',
      { goalCount: 1, weeks: [{ weekStart: '2026-11-23', weekEnd: '29 Nov' }] },
    ],
  ])('is failed for a 200 with %s (AC-4)', async (_name, body) => {
    reply(200, body);

    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });

  it('is session_ended for a 401 the handler accepts (AC-4)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(run()).resolves.toEqual({ kind: 'session_ended' });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['a 401 the handler refuses', 401, { code: 'other' }],
    ['a 403', 403, { code: 'forbidden' }],
    ['a 404', 404, { code: 'project_not_found' }],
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
