import { patchUpdateGoal } from './patch-update-goal';

const values = {
  name: 'Health',
  priority: 'P1',
  description: 'Notes',
  deadline: '2026-06-15',
  version: 3,
} as const;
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

describe('patchUpdateGoal', () => {
  it('patches the values with the version as JSON to the same-origin BFF route (AC-2)', async () => {
    reply(200, { id: 'g-1' });

    await patchUpdateGoal('g-1', values, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/goals/g-1');
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(values);
  });

  it('encodes the id in the URL (AC-2)', async () => {
    reply(200, { id: 'a/b' });

    await patchUpdateGoal('a/b?c', values, redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/goals/a%2Fb%3Fc');
  });

  it('maps a 200 to updated (AC-2)', async () => {
    reply(200, { id: 'g-1' });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({ kind: 'updated' });
  });

  it('maps a 409 stale_write to stale (AC-3)', async () => {
    reply(409, { code: 'stale_write' });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({ kind: 'stale' });
  });

  it.each([
    ['goal_archived', 'goal'],
    ['project_archived', 'project'],
  ] as const)('maps a 409 %s to archived with the cause %s (AC-4)', async (code, cause) => {
    reply(409, { code });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({
      kind: 'archived',
      cause,
    });
  });

  it('maps a 409 goal_name_taken to field_errors (AC-2)', async () => {
    reply(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { name: ['goal_name_taken'] },
    });
  });

  it('maps a 400 validation_failed to field_errors (AC-2)', async () => {
    reply(400, { code: 'validation_failed', fieldErrors: { deadline: ['calendar_date'] } });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { deadline: ['calendar_date'] },
    });
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-2)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-2)', async () => {
    reply(401, { code: 'something_else' });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-2)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({ kind: 'unexpected' });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 403', () => reply(403, { code: 'forbidden' })],
    ['a 404', () => reply(404, { code: 'goal_not_found' })],
    ['a 500 without a body', () => reply(500)],
    [
      'an unreadable 502',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('resolves to unexpected for %s, never rejects, never retries (AC-2)', async (_n, arrange) => {
    arrange();

    await expect(patchUpdateGoal('g-1', values, redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('patchUpdateGoal goal_deadline_before_today (US-04-21-web AC-4)', () => {
  it('maps a 422 goal_deadline_before_today to field_errors on deadline (AC-4)', async () => {
    reply(422, {
      code: 'goal_deadline_before_today',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });
  });

  it('still maps a 409 stale_write to stale (AC-4)', async () => {
    reply(409, { code: 'stale_write' });

    expect(await patchUpdateGoal('g-1', values, redirectIfEnded)).toEqual({ kind: 'stale' });
  });
});
