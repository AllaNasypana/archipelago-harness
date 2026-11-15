// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { sessionFailureResponse } from './session-failure-response';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('@/lib/db/session-repository', () => ({ deleteSessionByHash: vi.fn() }));

const COOKIE = '__Host-session';
const ID = 'S'.repeat(43);
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const clearing = [
  COOKIE,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];

beforeEach(() => {
  state.jar = fakeCookies({ [COOKIE]: ID });
  vi.mocked(deleteSessionByHash).mockReset();
});

describe('sessionFailureResponse', () => {
  it.each(['session_invalid', 'session_expired'])(
    'ends the session and answers 401 { code: %s } (AC-2)',
    async (code) => {
      const response = await sessionFailureResponse({ ok: false, status: 401, error: { code } });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledWith(sha256(ID));
      expect(state.jar.setCalls).toEqual([clearing]);
    },
  );

  it('clears the cookie for session_missing and deletes no row when there is no cookie hash (AC-5)', async () => {
    state.jar = fakeCookies();

    const response = await sessionFailureResponse({
      ok: false,
      status: 401,
      error: { code: 'session_missing' },
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it.each([
    ['unexpected', { ok: false as const, status: 500, error: { code: 'unexpected' } }],
    [
      'invalid_credentials',
      { ok: false as const, status: 401, error: { code: 'invalid_credentials' } },
    ],
  ])('only maps %s to a response, ending nothing (AC-2)', async (_name, failure) => {
    const response = await sessionFailureResponse(failure);

    expect(response.status).toBe(failure.status);
    expect(await response.json()).toEqual(failure.error);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toHaveLength(0);
  });
});
