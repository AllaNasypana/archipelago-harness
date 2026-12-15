import { patchUpdateContribution } from './patch-update-contribution';

const body = { date: '2026-12-10', durationMinutes: 90, note: null, version: 4 };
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

describe('patchUpdateContribution (US-04-07-web AC-3, AC-4, AC-5)', () => {
  it('sends the body as JSON in one PATCH to the same-origin BFF route of the id (AC-3)', async () => {
    reply(200, { id: 'c-1' });

    await patchUpdateContribution('c-1', body, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/contributions/c-1');
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('encodes the id in the URL path (AC-3)', async () => {
    reply(200, { id: 'x' });

    await patchUpdateContribution('a/b?c#d', body, redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/contributions/a%2Fb%3Fc%23d');
  });

  it('maps a 200 to updated (AC-3)', async () => {
    reply(200, { id: 'c-1' });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'updated',
    });
  });

  it('maps a 200 with an unreadable body to updated: the save stands (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'updated',
    });
  });

  it('maps a 409 week_finalized with fieldErrors.date to its own kind (US-04-13-web AC-3, AC-5)', async () => {
    reply(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'week_finalized',
      fieldErrors: { date: ['week_finalized'] },
    });
  });

  it('maps a 409 goal_completed to its own kind, by code (US-05-17-web AC-2)', async () => {
    reply(409, { code: 'goal_completed' });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'goal_completed',
    });
  });

  it.each([
    [422, 'goal_not_active_on_date'],
    [422, 'date_in_future'],
  ])('maps a %d %s with fieldErrors.date to field_errors (AC-4)', async (status, code) => {
    reply(status, { code, fieldErrors: { date: [code] } });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { date: [code] },
    });
  });

  it('maps a 400 on Duration to field_errors (AC-4)', async () => {
    reply(400, { code: 'validation_failed', fieldErrors: { durationMinutes: ['duration_range'] } });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { durationMinutes: ['duration_range'] },
    });
  });

  it.each([
    [409, 'stale_write', 'stale'],
    [404, 'contribution_not_found', 'deleted'],
    [409, 'goal_archived', 'not_editable'],
    [409, 'project_archived', 'not_editable'],
  ])(
    'maps a %d %s to the %s outcome (US-04-13-web AC-2, AC-3, AC-4)',
    async (status, code, kind) => {
      reply(status, { code });

      expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({ kind });
    },
  );

  it('maps a 403 forbidden to unexpected: the banner (AC-4, R7)', async () => {
    reply(403, { code: 'forbidden' });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-5)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-5)', async () => {
    reply(401, { code: 'other' });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-5)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await patchUpdateContribution('c-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    [
      'an unreadable 500',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 500 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('resolves to unexpected for %s and never rejects (AC-4)', async (_name, arrange) => {
    arrange();

    await expect(patchUpdateContribution('c-1', body, redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
