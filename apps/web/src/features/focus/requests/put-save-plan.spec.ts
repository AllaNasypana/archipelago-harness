import type { SavePlanBody } from '../types';
import { putSavePlan } from './put-save-plan';

const body: SavePlanBody = {
  version: 2,
  goals: [
    { goalId: 'goal-2', plannedAttention: 30 },
    { goalId: 'goal-1', plannedAttention: 50 },
  ],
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

describe('putSavePlan (US-06-07-web AC-2, AC-3, AC-5, AC-6)', () => {
  it('puts the body as JSON to the same-origin plan route of the encoded week (AC-2, AC-3)', async () => {
    reply(200);

    await putSavePlan('2026-11-23', body, redirectIfEnded);
    await putSavePlan('a/b?c', body, redirectIfEnded);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('PUT');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(body);
    expect((fetchMock.mock.calls[1] as [string])[0]).toBe('/api/focus/plans/a%2Fb%3Fc');
  });

  it('maps a 200 with an empty body to saved (AC-2)', async () => {
    reply(200);

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({ kind: 'saved' });
  });

  it('maps a 409 stale_write to stale and never asks redirectIfEnded (AC-5)', async () => {
    reply(409, { code: 'stale_write' });

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({ kind: 'stale' });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['project_archived', 'project-archived'],
    ['goal_archived', 'archived'],
    ['goal_completed', 'completed'],
  ])('maps a 409 %s to goals_refused, each Goal found by its index (AC-6)', async (code, state) => {
    reply(409, { code, fieldErrors: { 'goals.1.goalId': [code] } });

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'goals_refused',
      goals: [{ goalId: 'goal-1', state }],
    });
  });

  it.each([
    [422, 'week_in_past'],
    [422, 'week_beyond_planning_range'],
    [409, 'week_finalized'],
  ])('maps a %i %s to week_refused (AC-6)', async (status, code) => {
    reply(status, { code });

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'week_refused',
      reason: code,
    });
  });

  it('maps an accepted 401 to session_ended with the body handed over (AC-6)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 403', 403, { code: 'forbidden' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 without a body', 500, undefined],
  ])('maps %s to failed (AC-6)', async (_name, status, json) => {
    reply(status, json);

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({ kind: 'failed' });
  });

  it('maps a network error to failed, never rejecting and never retrying (AC-6)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    expect(await putSavePlan('2026-11-23', body, redirectIfEnded)).toEqual({ kind: 'failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
