import { getContributionTotal } from './get-contribution-total';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const called = () => new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getContributionTotal request (US-04-06-web AC-2, AC-5)', () => {
  it('GETs the same-origin total route once with no query for no filter (AC-2)', async () => {
    reply(200, { totalMinutes: 0, count: 0 });

    await getContributionTotal({}, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(init?.method ?? 'GET').toBe('GET');
    expect(called().pathname).toBe('/api/contributions/total');
    expect([...called().searchParams]).toEqual([]);
  });

  it('sends exactly the present filters, and no key for an absent one (AC-2)', async () => {
    reply(200, { totalMinutes: 0, count: 0 });

    await getContributionTotal({ to: '2026-11-28', goalId: GOAL }, redirectIfEnded);

    expect(Object.fromEntries(called().searchParams)).toEqual({
      to: '2026-11-28',
      goalId: GOAL,
    });
  });

  it('sends all four filters and no limit, cursor or excludeId when none is given (AC-2, AC-6)', async () => {
    reply(200, { totalMinutes: 0, count: 0 });
    const filters = { from: '2026-11-09', to: '2026-11-28', projectId: ID, goalId: GOAL };

    await getContributionTotal(filters, redirectIfEnded);

    expect(Object.fromEntries(called().searchParams)).toEqual(filters);
  });

  it('sends excludeId after the four filters when given (AC-6)', async () => {
    reply(200, { totalMinutes: 0, count: 0 });
    const filters = { from: '2026-11-09', to: '2026-11-28', projectId: ID, goalId: GOAL };

    await getContributionTotal({ ...filters, excludeId: ID }, redirectIfEnded);

    expect(Object.fromEntries(called().searchParams)).toEqual({ ...filters, excludeId: ID });
    expect([...called().searchParams.keys()].at(-1)).toBe('excludeId');
  });

  it('sends a day with its excludeId alone (AC-6)', async () => {
    reply(200, { totalMinutes: 0, count: 0 });

    await getContributionTotal(
      { from: '2026-11-10', to: '2026-11-10', excludeId: ID },
      redirectIfEnded,
    );

    expect(Object.fromEntries(called().searchParams)).toEqual({
      from: '2026-11-10',
      to: '2026-11-10',
      excludeId: ID,
    });
  });

  it('maps a 200 to the total (AC-1)', async () => {
    reply(200, { totalMinutes: 150, count: 3 });

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({
      kind: 'total',
      total: { totalMinutes: 150, count: 3 },
    });
  });

  it('keeps a zero total with no matching row (AC-1)', async () => {
    reply(200, { totalMinutes: 0, count: 0 });

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({
      kind: 'total',
      total: { totalMinutes: 0, count: 0 },
    });
  });

  it.each([
    ['not an object', 'x'],
    ['a null body', null],
    ['a text total', { totalMinutes: '150', count: 3 }],
    ['a text count', { totalMinutes: 150, count: '3' }],
    ['no count', { totalMinutes: 150 }],
    ['no totalMinutes', { count: 3 }],
  ])('is failed for a 200 body with %s (AC-5)', async (_name, body) => {
    reply(200, body);

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({ kind: 'failed' });
  });

  it('is failed for a 200 with an unreadable body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({ kind: 'failed' });
  });

  it('is session_ended when the BFF says the session ended, after asking the handler (AC-5)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['another 401', 401, { code: 'other' }],
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 with no body', 500, undefined],
  ])('is failed for %s, without a retry (AC-5)', async (_name, status, body) => {
    reply(status, body);

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({ kind: 'failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is failed, not a rejection, when fetch rejects, and does not retry (AC-5)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    await expect(getContributionTotal({}, redirectIfEnded)).resolves.toEqual({ kind: 'failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
