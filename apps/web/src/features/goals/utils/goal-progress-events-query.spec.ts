import { GOAL_PROGRESS_EVENTS_QUERY_KEY } from '../constants';
import {
  GoalProgressEventsReadError,
  goalProgressEventsQueryKey,
  goalProgressEventsQueryOptions,
} from './goal-progress-events-query';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const GOAL = 'g-1';
const event = {
  id: 'e-1',
  previousProgress: 65,
  newProgress: 72,
  note: null,
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  finalized: false,
};
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const run = (pageParam: string | null = null) =>
  (
    goalProgressEventsQueryOptions(GOAL, redirectIfEnded).queryFn as (
      c: unknown,
    ) => Promise<unknown>
  )({
    pageParam,
    queryKey: goalProgressEventsQueryKey(GOAL),
    signal: new AbortController().signal,
    direction: 'forward',
  });

describe('goalProgressEventsQueryKey (US-05-04-web AC-1, R15)', () => {
  it('is the history prefix and the Goal id, with no cursor (AC-1)', () => {
    expect(goalProgressEventsQueryKey(GOAL)).toEqual([...GOAL_PROGRESS_EVENTS_QUERY_KEY, GOAL]);
  });

  it('gives each Goal its own key, apart from the Goals List key (AC-1)', () => {
    expect(goalProgressEventsQueryKey('g-2')).not.toEqual(goalProgressEventsQueryKey(GOAL));
    expect(GOAL_PROGRESS_EVENTS_QUERY_KEY).toEqual(['goals', 'progress-events']);
  });
});

describe('goalProgressEventsQueryOptions (US-05-04-web AC-2, AC-4, AC-5)', () => {
  it('starts without a cursor and keys by the Goal (AC-2)', () => {
    const options = goalProgressEventsQueryOptions(GOAL, redirectIfEnded);

    expect(options.initialPageParam).toBeNull();
    expect(options.queryKey).toEqual(goalProgressEventsQueryKey(GOAL));
  });

  it('asks for the page after nextCursor, and for none after the last page (AC-2)', () => {
    const next = goalProgressEventsQueryOptions(GOAL, redirectIfEnded).getNextPageParam as (
      last: unknown,
    ) => unknown;

    expect(next({ items: [], nextCursor: 'CUR-2', totalCount: 14 })).toBe('CUR-2');
    expect(next({ items: [], nextCursor: null, totalCount: 14 })).toBeNull();
  });

  it('resolves the page with its totalCount and sends the page param as the cursor (AC-2)', async () => {
    const page = { items: [event], nextCursor: 'CUR-3', totalCount: 14 };
    reply(200, page);

    await expect(run('CUR-2')).resolves.toEqual(page);
    expect(
      new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').searchParams.get('cursor'),
    ).toBe('CUR-2');
  });

  it('throws a failed read error for a failed page (AC-4)', async () => {
    reply(500, { code: 'unexpected' });

    const error = await run().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(GoalProgressEventsReadError);
    expect(error).toMatchObject({ kind: 'failed' });
  });

  it('throws a session_ended read error for an ended session, after asking the handler (AC-5)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    const error = await run().catch((e: unknown) => e);

    expect(error).toMatchObject({ kind: 'session_ended' });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });
});
