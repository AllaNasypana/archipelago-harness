import { postGoalTransition } from './post-goal-transition';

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

describe('postGoalTransition', () => {
  it.each(['archive', 'restore'] as const)(
    'POSTs %s with no body to the same-origin BFF route (AC-2, AC-3, AC-5)',
    async (action) => {
      reply(200, { id: 'g-1' });

      await postGoalTransition('g-1', action, redirectIfEnded);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`/api/goals/g-1/${action}`);
      expect(init.method).toBe('POST');
      expect(init.body ?? null).toBeNull();
    },
  );

  it('encodes the id in the URL (AC-5)', async () => {
    reply(200, { id: 'a/b' });

    await postGoalTransition('a/b?c', 'archive', redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/goals/a%2Fb%3Fc/archive');
  });

  it('maps a 200 to done, so a repeat on the target state is a success (AC-3, AC-5)', async () => {
    reply(200, { id: 'g-1' });

    expect(await postGoalTransition('g-1', 'restore', redirectIfEnded)).toEqual({ kind: 'done' });
  });

  it.each(['archive', 'restore'] as const)(
    'maps a 409 project_archived to project_archived for %s (AC-6)',
    async (action) => {
      reply(409, { code: 'project_archived' });

      expect(await postGoalTransition('g-1', action, redirectIfEnded)).toEqual({
        kind: 'project_archived',
      });
      expect(redirectIfEnded).not.toHaveBeenCalled();
    },
  );

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-2)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postGoalTransition('g-1', 'archive', redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-2)', async () => {
    reply(401, { code: 'something_else' });

    expect(await postGoalTransition('g-1', 'archive', redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-2)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await postGoalTransition('g-1', 'archive', redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['another 409 code', () => reply(409, { code: 'stale_write' })],
    ['a 409 without a body', () => reply(409)],
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a 403', () => reply(403, { code: 'forbidden' })],
    ['a 404', () => reply(404, { code: 'goal_not_found' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 502',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'resolves to unexpected for %s, never rejects, never retries (AC-2, AC-3)',
    async (_name, arrange) => {
      arrange();

      await expect(postGoalTransition('g-1', 'archive', redirectIfEnded)).resolves.toEqual({
        kind: 'unexpected',
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});
