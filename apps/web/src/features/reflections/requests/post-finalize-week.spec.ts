import { postFinalizeWeek } from './post-finalize-week';

const WEEK = '2026-11-16';
const BODY = { reviewVersion: 'review-1', answersVersion: 0 };
const fetchMock = vi.fn<typeof fetch>();
const answer = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
/** As `useSessionEndedRedirect`: it takes the codes of an ended session only. */
const redirectIfEnded = vi.fn((body: unknown) =>
  String((body as { code?: unknown } | null)?.code).startsWith('session_'),
);
const post = () => postFinalizeWeek(WEEK, BODY, redirectIfEnded);

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('postFinalizeWeek (AC-3, AC-5)', () => {
  it('posts the confirmation to the BFF and reads 204 as finalized (AC-3)', async () => {
    answer(204);

    expect(await post()).toEqual({ kind: 'finalized' });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`/api/reflections/weeks/${WEEK}/finalize`);
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual(BODY);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'reads 401 %s as an ended session (AC-5)',
    async (code) => {
      answer(401, { code });

      expect(await post()).toEqual({ kind: 'session_ended' });
      expect(redirectIfEnded).toHaveBeenCalledExactlyOnceWith({ code });
    },
  );

  it.each([
    [400, 'validation_failed'],
    [401, 'invalid_credentials'],
    [403, 'origin_not_allowed'],
    [500, 'unexpected'],
  ])('reads %i %s as failed, sent once (AC-5)', async (status, code) => {
    answer(status, { code });

    expect(await post()).toEqual({ kind: 'failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reads a 409 by its code: week_review_changed only as refused (US-08-10-web AC-1)', async () => {
    answer(409, { code: 'week_review_changed' });
    expect(await post()).toEqual({ kind: 'refused' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    for (const body of [{ code: 'stale_write' }, undefined]) {
      answer(409, body);
      expect(await post()).toEqual({ kind: 'failed' });
    }
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('reads a network error as failed (AC-5)', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await post()).toEqual({ kind: 'failed' });
  });
});
