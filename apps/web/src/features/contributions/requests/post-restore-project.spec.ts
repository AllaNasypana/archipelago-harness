import { postRestoreProject } from './post-restore-project';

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

describe('postRestoreProject (US-04-14-web AC-3, AC-4, AC-5)', () => {
  it('POSTs the restore route of the Project with no body, the id encoded, once (AC-3)', async () => {
    reply(200, { id: 'p-1' });

    await postRestoreProject('a/b?c', redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/projects/a%2Fb%3Fc/restore');
    expect(init.method).toBe('POST');
    expect(init.body ?? null).toBeNull();
  });

  it('maps a 200 to restored (AC-3)', async () => {
    reply(200, { id: 'p-1' });

    expect(await postRestoreProject('p-1', redirectIfEnded)).toEqual({ kind: 'restored' });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded takes it (AC-5)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postRestoreProject('p-1', redirectIfEnded)).toEqual({ kind: 'session_ended' });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not take to unexpected (AC-5)', async () => {
    reply(401, { code: 'something_else' });

    expect(await postRestoreProject('p-1', redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['a 409 project_archived (the route has none)', () => reply(409, { code: 'project_archived' })],
    ['a 404', () => reply(404, { code: 'project_not_found' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])('resolves to unexpected for %s, never rejects, never retries (AC-4)', async (_n, arrange) => {
    arrange();

    await expect(postRestoreProject('p-1', redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });
});
