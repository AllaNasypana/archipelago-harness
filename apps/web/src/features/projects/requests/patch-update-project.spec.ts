import { patchUpdateProject } from './patch-update-project';

const values = { name: 'Health', priority: 'P1', description: 'Notes', version: 3 } as const;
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

describe('patchUpdateProject', () => {
  it('patches the values with the version as JSON to the same-origin BFF route (AC-3)', async () => {
    reply(200, { id: 'p-1' });

    await patchUpdateProject('p-1', values, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/projects/p-1');
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(values);
  });

  it('encodes the id in the URL (AC-3)', async () => {
    reply(200, { id: 'a/b' });

    await patchUpdateProject('a/b?c', values, redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/projects/a%2Fb%3Fc');
  });

  it('maps a 200 to updated (AC-3)', async () => {
    reply(200, { id: 'p-1' });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toMatchObject({
      kind: 'updated',
    });
  });

  it('maps a 409 stale_write to stale (AC-4)', async () => {
    reply(409, { code: 'stale_write' });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({ kind: 'stale' });
  });

  it('maps a 409 project_archived to archived (AC-5)', async () => {
    reply(409, { code: 'project_archived' });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({
      kind: 'archived',
    });
  });

  it('maps a 409 project_name_taken to field_errors (AC-2)', async () => {
    reply(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { name: ['project_name_taken'] },
    });
  });

  it('maps a 400 validation_failed to field_errors (AC-2)', async () => {
    reply(400, { code: 'validation_failed', fieldErrors: { priority: ['is_in'] } });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { priority: ['is_in'] },
    });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-6)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-6)', async () => {
    reply(401, { code: 'something_else' });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-6)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await patchUpdateProject('p-1', values, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 502',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('resolves to unexpected for %s, never rejects, never retries (AC-6)', async (_n, arrange) => {
    arrange();

    await expect(patchUpdateProject('p-1', values, redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
