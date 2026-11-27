import { postProjectTransition } from './post-project-transition';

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

describe('postProjectTransition', () => {
  it.each(['archive', 'restore'] as const)(
    'POSTs %s with no body to the same-origin BFF route (AC-3, AC-4, AC-6)',
    async (action) => {
      reply(200, { id: 'p-1' });

      await postProjectTransition('p-1', action, redirectIfEnded);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`/api/projects/p-1/${action}`);
      expect(init.method).toBe('POST');
      expect(init.body ?? null).toBeNull();
    },
  );

  it('encodes the id in the URL (AC-6)', async () => {
    reply(200, { id: 'a/b' });

    await postProjectTransition('a/b?c', 'archive', redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/projects/a%2Fb%3Fc/archive');
  });

  it('maps a 200 to done (AC-3, AC-4)', async () => {
    reply(200, { id: 'p-1' });

    expect(await postProjectTransition('p-1', 'restore', redirectIfEnded)).toEqual({
      kind: 'done',
    });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-6)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postProjectTransition('p-1', 'archive', redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-6)', async () => {
    reply(401, { code: 'something_else' });

    expect(await postProjectTransition('p-1', 'archive', redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-6)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await postProjectTransition('p-1', 'archive', redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a 403', () => reply(403, { code: 'forbidden' })],
    ['a 404', () => reply(404, { code: 'project_not_found' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 502',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'resolves to unexpected for %s, never rejects, never retries (AC-3, AC-4, AC-6)',
    async (_n, arrange) => {
      arrange();

      await expect(postProjectTransition('p-1', 'archive', redirectIfEnded)).resolves.toEqual({
        kind: 'unexpected',
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});
