import { postCreateContribution } from './post-create-contribution';

const body = {
  goalId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  date: '2026-12-10',
  durationMinutes: 90,
  note: null,
  requestId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60',
};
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

describe('postCreateContribution (AC-3, AC-5)', () => {
  it('posts the body, requestId included, as JSON to the same-origin BFF route (AC-3)', async () => {
    reply(201, { id: 'c-1' });

    await postCreateContribution(body, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/contributions');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('maps a 201 to created (AC-3)', async () => {
    reply(201, { id: 'c-1' });

    expect(await postCreateContribution(body, redirectIfEnded)).toMatchObject({ kind: 'created' });
  });

  it('maps a 409 week_finalized with fieldErrors.date to field_errors (AC-4)', async () => {
    reply(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } });

    expect(await postCreateContribution(body, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { date: ['week_finalized'] },
    });
  });

  it('maps a 409 goal_completed with fieldErrors.goalId to field_errors (AC-4)', async () => {
    reply(409, { code: 'goal_completed', fieldErrors: { goalId: ['goal_completed'] } });

    expect(await postCreateContribution(body, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: { goalId: ['goal_completed'] },
    });
  });

  it.each([['session_invalid'], ['session_expired'], ['session_missing']])(
    'maps a 401 %s to session_ended when redirectIfEnded handles it (AC-5)',
    async (code) => {
      reply(401, { code });
      redirectIfEnded.mockReturnValue(true);

      expect(await postCreateContribution(body, redirectIfEnded)).toEqual({
        kind: 'session_ended',
      });
      expect(redirectIfEnded).toHaveBeenCalledWith({ code });
    },
  );

  it('maps a 401 that redirectIfEnded does not handle to unexpected (AC-5)', async () => {
    reply(401, { code: 'other' });

    expect(await postCreateContribution(body, redirectIfEnded)).toEqual({ kind: 'unexpected' });
  });

  it('does not ask redirectIfEnded about a non-401 answer (AC-5)', async () => {
    reply(500, { code: 'session_expired' });

    expect(await postCreateContribution(body, redirectIfEnded)).toEqual({ kind: 'unexpected' });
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
  ])('resolves to unexpected for %s and never rejects (AC-3)', async (_name, arrange) => {
    arrange();

    await expect(postCreateContribution(body, redirectIfEnded)).resolves.toEqual({
      kind: 'unexpected',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
