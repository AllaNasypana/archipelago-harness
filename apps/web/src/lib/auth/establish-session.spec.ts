// @vitest-environment node
import { createSession } from '@/lib/auth/session';
import { establishSession } from './establish-session';

vi.mock('@/lib/auth/session', () => ({ createSession: vi.fn() }));

const createMock = vi.mocked(createSession);
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const b64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (payload: unknown) => `${b64url({ alg: 'HS256' })}.${b64url(payload)}.sig`;

const credentials = {
  accessToken: jwt({ sub: USER_ID }),
  accessTokenExpiresAt: '2026-11-14T12:15:00.000Z',
  refreshToken: 'REFRESH',
  sessionExpiresAt: '2026-12-14T12:00:00.000Z',
};

beforeEach(() => {
  createMock.mockReset();
  createMock.mockResolvedValue(undefined);
});

describe('establishSession (AC-4, AC-5)', () => {
  it('creates the session from the subject and the parsed dates and returns true (AC-4)', async () => {
    expect(await establishSession(credentials)).toBe(true);

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith({
      userId: USER_ID,
      accessToken: credentials.accessToken,
      refreshToken: 'REFRESH',
      accessTokenExpiresAt: new Date('2026-11-14T12:15:00.000Z'),
      expiresAt: new Date('2026-12-14T12:00:00.000Z'),
    });
  });

  it.each([
    ['an access token without a subject', { accessToken: jwt({}) }],
    ['an access token that is not a JWT', { accessToken: 'not-a-jwt' }],
    ['a sessionExpiresAt that is not a date', { sessionExpiresAt: 'x' }],
    ['an accessTokenExpiresAt that is not a date', { accessTokenExpiresAt: 'x' }],
  ])('returns false and creates nothing for %s (AC-5)', async (_name, change) => {
    expect(await establishSession({ ...credentials, ...change })).toBe(false);

    expect(createMock).not.toHaveBeenCalled();
  });

  it('returns false when createSession rejects (AC-5)', async () => {
    createMock.mockRejectedValue(new Error('db down'));

    expect(await establishSession(credentials)).toBe(false);
  });

  it('returns false when createSession throws synchronously (AC-5)', async () => {
    createMock.mockImplementation(() => {
      throw new Error('boom');
    });

    expect(await establishSession(credentials)).toBe(false);
  });

  it('never logs credentials (AC-5)', async () => {
    const spies = (['log', 'error', 'warn', 'info'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );
    createMock.mockRejectedValue(new Error('db down'));

    await establishSession(credentials);

    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    vi.restoreAllMocks();
  });
});
