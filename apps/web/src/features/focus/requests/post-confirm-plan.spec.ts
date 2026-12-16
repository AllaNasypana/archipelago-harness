import type { ConfirmPlanBody } from '../types';
import { postConfirmPlan } from './post-confirm-plan';

const body: ConfirmPlanBody = {
  version: 0,
  goals: [
    { goalId: 'goal-2', plannedAttention: 30 },
    { goalId: 'goal-1', plannedAttention: '5%' },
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

describe('postConfirmPlan (US-06-02-web AC-3, AC-4, AC-5)', () => {
  it('posts the body as JSON to the same-origin plan route of the week (AC-3)', async () => {
    reply(201);

    await postConfirmPlan('2026-11-23', body, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('encodes the week in the URL (AC-3)', async () => {
    reply(201);

    await postConfirmPlan('a/b?c', body, redirectIfEnded);

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/focus/plans/a%2Fb%3Fc');
  });

  it('maps a 201 with an empty body to confirmed (AC-3)', async () => {
    reply(201);

    expect(await postConfirmPlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'confirmed',
    });
  });

  it('maps a 409 stale_write to plan_exists (AC-5)', async () => {
    reply(409, { code: 'stale_write' });

    expect(await postConfirmPlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'plan_exists',
    });
    expect(redirectIfEnded).not.toHaveBeenCalled();
  });

  it('maps an accepted 401 to session_ended and hands redirectIfEnded the body (AC-5)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    expect(await postConfirmPlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'session_ended',
    });
    expect(redirectIfEnded).toHaveBeenCalledWith({ code: 'session_expired' });
  });

  it.each([
    ['a 401 redirectIfEnded does not accept', 401, { code: 'invalid_credentials' }],
    ['a 409 with another code', 409, { code: 'week_finalized' }],
    ['a 400', 400, { code: 'validation_failed' }],
    ['a 403', 403, { code: 'forbidden' }],
    ['a 404', 404, { code: 'goal_not_found' }],
    ['a 422', 422, { code: 'unprocessable' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 500 without a body', 500, undefined],
    ['a 200', 200, { id: 'x' }],
  ])('maps %s to failed (AC-4)', async (_name, status, json) => {
    reply(status, json);

    expect(await postConfirmPlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'failed',
    });
  });

  it('maps a network error and an unreadable error body to failed, never rejecting (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    expect(await postConfirmPlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'failed',
    });

    fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }));
    expect(await postConfirmPlan('2026-11-23', body, redirectIfEnded)).toEqual({
      kind: 'failed',
    });
  });

  it('never repeats a failed call on its own (AC-4)', async () => {
    reply(500, { code: 'unexpected' });

    await postConfirmPlan('2026-11-23', body, redirectIfEnded);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
