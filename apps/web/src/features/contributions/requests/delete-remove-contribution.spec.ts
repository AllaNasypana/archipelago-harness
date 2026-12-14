import { deleteRemoveContribution } from './delete-remove-contribution';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, json?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(json === undefined ? null : JSON.stringify(json), { status }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('deleteRemoveContribution (US-04-08-web AC-3, AC-4, AC-5, AC-6, AC-7)', () => {
  it('sends one body-less DELETE to the same-origin BFF route of the id (AC-3)', async () => {
    reply(204);

    await deleteRemoveContribution('c-1', redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/contributions/c-1');
    expect(init.method).toBe('DELETE');
    expect(init.body ?? null).toBeNull();
  });

  it('encodes the id in the URL path (AC-3)', async () => {
    reply(204);

    await deleteRemoveContribution('a/b?c#d', redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/contributions/a%2Fb%3Fc%23d');
  });

  it('maps a 204 to deleted without reading a body (AC-4)', async () => {
    reply(204);

    expect(await deleteRemoveContribution('c-1', redirectIfEnded)).toEqual({ kind: 'deleted' });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    [404, 'contribution_not_found', 'deleted'],
    [409, 'week_finalized', 'not_deletable'],
    [409, 'project_archived', 'not_deletable'],
    [409, 'goal_archived', 'not_deletable'],
    [409, 'stale_write', 'stale'],
    [409, 'goal_completed', 'goal_completed'],
    [403, 'forbidden', 'unexpected'],
    [500, 'unexpected', 'unexpected'],
  ])(
    'maps a %d %s to the %s outcome (AC-4 to AC-7; US-05-17-web AC-3)',
    async (status, code, kind) => {
      reply(status, { code });

      expect(await deleteRemoveContribution('c-1', redirectIfEnded)).toEqual({ kind });
    },
  );

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-7)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await deleteRemoveContribution('c-1', redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-7)', async () => {
    reply(401, { code: 'other' });

    expect(await deleteRemoveContribution('c-1', redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it.each([
    [
      'an unreadable 500',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 500 })),
    ],
    [
      'an unreadable 409',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 409 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'resolves to unexpected for %s, never rejects and never retries (AC-7)',
    async (_name, arrange) => {
      arrange();

      await expect(deleteRemoveContribution('c-1', redirectIfEnded)).resolves.toEqual({
        kind: 'unexpected',
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});
