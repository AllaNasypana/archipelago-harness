import { patchUpdateGoalProgress } from './patch-update-goal-progress';

const body = { progress: 70, note: 'Long run', version: 3 };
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

describe('patchUpdateGoalProgress (US-05-02-web AC-3, AC-4)', () => {
  it('patches the body as JSON to the same-origin progress route (AC-3)', async () => {
    reply(200, { id: 'g-1' });

    await patchUpdateGoalProgress('g-1', body, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/goals/g-1/progress');
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('encodes the id in the URL (AC-3)', async () => {
    reply(200, { id: 'a/b' });

    await patchUpdateGoalProgress('a/b?c', body, redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/goals/a%2Fb%3Fc/progress');
  });

  it('maps a 200 to updated (AC-3)', async () => {
    reply(200, { id: 'g-1' });

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'updated',
    });
  });

  it('maps an accepted 401 to session_ended and hands redirectIfEnded the body (AC-4)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it('maps a 401 that redirectIfEnded does not accept to unexpected (AC-4)', async () => {
    reply(401, { code: 'invalid_credentials' });

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it.each([
    ['400', 400, { code: 'validation_failed' }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'goal_not_found' }],
    ['409 with an unknown code', 409, { code: 'week_finalized' }],
    ['422', 422, { code: 'progress_locked' }],
    ['500', 500, { code: 'unexpected' }],
    ['a 500 without a body', 500, undefined],
  ])('maps a %s to unexpected (AC-4, C1)', async (_name, status, json) => {
    reply(status, json);

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['stale_write', 'stale'],
    ['goal_completed', 'locked'],
    ['goal_archived', 'locked'],
    ['project_archived', 'locked'],
  ])('maps a 409 %s to %s (US-05-03-web AC-1, AC-3)', async (code, kind) => {
    reply(409, { code });

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({ kind });
    expect(redirectIfEnded).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('maps a network error and an unreadable error body to unexpected, never rejecting (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });

    fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }));
    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });

  it('never repeats a failed call on its own (AC-4)', async () => {
    reply(500, { code: 'unexpected' });

    await patchUpdateGoalProgress('g-1', body, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('patchUpdateGoalProgress field errors (US-05-06-web AC-6, C4)', () => {
  it.each([
    ['progress', { progress: ['progress_range'] }],
    ['note', { note: ['max_length'] }],
    ['both fields', { progress: ['progress_range'], note: ['control_characters'] }],
  ])('maps a 400 validation_failed with the errors of %s to field_errors', async (_n, errors) => {
    reply(400, { code: 'validation_failed', fieldErrors: errors });

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'field_errors',
      fieldErrors: errors,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 400 with another field', 400, { code: 'validation_failed', fieldErrors: { x: ['y'] } }],
    ['a 400 without fieldErrors', 400, { code: 'validation_failed' }],
    ['a 422 goal_progress_unchanged', 422, { code: 'goal_progress_unchanged' }],
    ['a 500 unexpected', 500, { code: 'unexpected' }],
    ['a 500 with field errors', 500, { code: 'unexpected', fieldErrors: { note: ['x'] } }],
  ])('maps %s to unexpected', async (_name, status, json) => {
    reply(status, json);

    expect(await patchUpdateGoalProgress('g-1', body, redirectIfEnded)).toEqual({
      kind: 'unexpected',
    });
  });
});
