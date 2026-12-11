import { postRestoreGoal } from './post-restore-goal';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();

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

describe('postRestoreGoal (US-04-14-web AC-3, AC-4, AC-5)', () => {
  it('POSTs the restore route of the Goal with no body, the id encoded, once (AC-3)', async () => {
    reply(200, { id: 'g-1' });

    await postRestoreGoal('a/b?c', redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/goals/a%2Fb%3Fc/restore');
    expect(init.method).toBe('POST');
    expect(init.body ?? null).toBeNull();
  });

  it('maps a 200 to restored without reading the body (AC-3)', async () => {
    reply(200, { id: 'g-1' });

    expect(await postRestoreGoal('g-1', redirectIfEnded)).toEqual({ kind: 'restored' });
  });

  it('maps a 409 project_archived to project_archived (AC-4)', async () => {
    reply(409, { code: 'project_archived' });

    expect(await postRestoreGoal('g-1', redirectIfEnded)).toEqual({ kind: 'project_archived' });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded takes it (AC-5)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postRestoreGoal('g-1', redirectIfEnded)).toEqual({ kind: 'session_ended' });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not take to unexpected (AC-5)', async () => {
    reply(401, { code: 'something_else' });

    expect(await postRestoreGoal('g-1', redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['another 409 code', () => reply(409, { code: 'stale_write' })],
    ['a 409 without a body', () => reply(409)],
    ['a 404', () => reply(404, { code: 'goal_not_found' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    [
      'an unreadable 502',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])('resolves to unexpected for %s, never rejects, never retries (AC-4)', async (_n, arrange) => {
    arrange();

    await expect(postRestoreGoal('g-1', redirectIfEnded)).resolves.toEqual({ kind: 'unexpected' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });
});
