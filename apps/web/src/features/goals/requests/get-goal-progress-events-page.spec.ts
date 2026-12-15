import { getGoalProgressEventsPage } from './get-goal-progress-events-page';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const event = {
  id: 'e-1',
  previousProgress: 65,
  newProgress: 72,
  note: 'Long run',
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  finalized: false,
};
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const called = () => new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x');
const run = (goalId = 'g-1', cursor: string | null = null) =>
  getGoalProgressEventsPage(goalId, cursor, redirectIfEnded);

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getGoalProgressEventsPage request (US-05-04-web AC-2)', () => {
  it('GETs the same-origin BFF route of the Goal once, with no query for the first page (AC-2)', async () => {
    reply(200, { items: [], nextCursor: null, totalCount: 0 });

    await run('g-1');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit | undefined];
    expect(init?.method ?? 'GET').toBe('GET');
    expect(called().pathname).toBe('/api/goals/g-1/progress-events');
    expect([...called().searchParams]).toEqual([]);
  });

  it('encodes the Goal id in the path (AC-2)', async () => {
    reply(200, { items: [], nextCursor: null, totalCount: 0 });

    await run('a b/c?d');

    expect((fetchMock.mock.calls[0] as [string])[0]).toContain(
      '/api/goals/a%20b%2Fc%3Fd/progress-events',
    );
  });

  it('sends the cursor encoded after page 1, and nothing else (AC-2)', async () => {
    reply(200, { items: [], nextCursor: null, totalCount: 0 });

    await run('g-1', 'a b/c=?');

    expect(Object.fromEntries(called().searchParams)).toEqual({ cursor: 'a b/c=?' });
  });
});

describe('getGoalProgressEventsPage outcomes (AC-2, AC-4, AC-5)', () => {
  it('maps a 200 to the page with its totalCount (AC-2)', async () => {
    reply(200, {
      items: [event, { ...event, id: 'e-2', note: null }],
      nextCursor: 'C1',
      totalCount: 14,
    });

    await expect(run()).resolves.toEqual({
      kind: 'page',
      page: {
        items: [event, { ...event, id: 'e-2', note: null }],
        nextCursor: 'C1',
        totalCount: 14,
      },
    });
  });

  it.each([
    ['not an object', 'x'],
    ['no items', { nextCursor: null, totalCount: 0 }],
    ['a bad nextCursor', { items: [], nextCursor: 5, totalCount: 0 }],
    ['no totalCount', { items: [], nextCursor: null }],
    ['a totalCount that is text', { items: [], nextCursor: null, totalCount: '3' }],
    [
      'an item with a text newProgress',
      { items: [{ ...event, newProgress: '72' }], nextCursor: null, totalCount: 1 },
    ],
    [
      'an item with no previousProgress',
      { items: [{ ...event, previousProgress: undefined }], nextCursor: null, totalCount: 1 },
    ],
    [
      'an item with a numeric note',
      { items: [{ ...event, note: 3 }], nextCursor: null, totalCount: 1 },
    ],
    [
      'an item with no occurredAt',
      { items: [{ ...event, occurredAt: undefined }], nextCursor: null, totalCount: 1 },
    ],
    [
      'an item with no timeZone',
      { items: [{ ...event, timeZone: undefined }], nextCursor: null, totalCount: 1 },
    ],
    [
      'an item with a non-boolean finalized',
      { items: [{ ...event, finalized: 1 }], nextCursor: null, totalCount: 1 },
    ],
    [
      'an item with no id',
      { items: [{ ...event, id: undefined }], nextCursor: null, totalCount: 1 },
    ],
  ])('is failed for a 200 body with %s (AC-4)', async (_name, body) => {
    reply(200, body);

    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });

  it('is session_ended when the BFF says so and the handler accepts it (AC-5)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(run()).resolves.toEqual({ kind: 'session_ended' });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['a 401 the handler refuses', 401, { code: 'other' }],
    ['a 400', 400, { code: 'validation_failed' }],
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
