// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { POST } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));
vi.mock('@/lib/db/session-repository', () => ({
  insertSession: vi.fn(),
  findSessionByHash: vi.fn(),
  withLockedSession: vi.fn(),
  deleteSessionByHash: vi.fn(),
  deleteLockedSession: vi.fn(),
}));

const APP_ORIGIN = 'http://localhost:3000';
const SESSION = '__Host-session';
const SESSION_ID = 'S'.repeat(43);
const WEEK = '2026-11-16';
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const sessionClear = [
  SESSION,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];
const row = (expiresAt: Date) => ({
  idHash: sha256(SESSION_ID),
  userId: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: new Date(NOW + 900_000),
  expiresAt,
  createdAt: new Date(NOW),
});
const body = { reviewVersion: 'a'.repeat(64), answersVersion: 2 };
const fetchMock = vi.fn<typeof fetch>();
const nest = (status: number, answer: unknown) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(answer), { status }));

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: SESSION_ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  fetchMock.mockReset();
  nest(200, {
    weekStart: WEEK,
    weekEnd: '2026-11-22',
    timeZone: 'Europe/Kyiv',
    status: 'finalized',
    finalizedAt: '2026-11-27T23:30:00.000Z',
  });
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const url = `${APP_ORIGIN}/api/reflections/weeks/${WEEK}/finalize`;
const context = { params: Promise.resolve({ week: WEEK }) };
const post = (sent: string | null = JSON.stringify(body), origin: string | null = APP_ORIGIN) =>
  POST(
    new Request(url, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body: sent,
    }),
    context,
  );
const sent = () => JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string);
const quiet = () => {
  for (const method of ['log', 'info', 'warn', 'error'] as const) {
    expect(console[method]).not.toHaveBeenCalled();
  }
};

describe('POST finalize (AC-3, AC-5)', () => {
  it('forwards the two versions and answers 204 with no body (AC-3)', async () => {
    const response = await post(JSON.stringify({ ...body, workspaceId: 'x', status: 'pending' }));

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/api/v1/reflections/weeks/${WEEK}/finalize`,
    );
    expect(sent()).toEqual(body);
    quiet();
  });

  it.each([0, 2147483647])('accepts answersVersion %i (AC-3)', async (answersVersion) => {
    const response = await post(JSON.stringify({ ...body, answersVersion }));

    expect(response.status).toBe(204);
    expect(sent()).toEqual({ ...body, answersVersion });
  });

  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
  ])('answers 403 for %s with no call (AC-3)', async (_name, origin) => {
    const response = await post(undefined, origin);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['no body', null],
    ['no JSON', 'review'],
    ['an array', '[]'],
    ['no reviewVersion', JSON.stringify({ answersVersion: 2 })],
    ['a numeric reviewVersion', JSON.stringify({ ...body, reviewVersion: 1 })],
    ['no answersVersion', JSON.stringify({ reviewVersion: 'x' })],
    ['a text answersVersion', JSON.stringify({ ...body, answersVersion: '2' })],
    ['a negative answersVersion', JSON.stringify({ ...body, answersVersion: -1 })],
    ['a fraction', JSON.stringify({ ...body, answersVersion: 1.5 })],
    ['a version past the limit', JSON.stringify({ ...body, answersVersion: 2147483648 })],
  ])('answers 400 validation_failed for %s with no call (AC-3)', async (_name, value) => {
    const response = await post(value);

    expect(response.status).toBe(400);
    expect(await response.text()).toBe('{"code":"validation_failed"}');
    expect(fetchMock).not.toHaveBeenCalled();
    quiet();
  });

  it('passes 409 week_review_changed on (AC-5)', async () => {
    nest(409, { code: 'week_review_changed' });

    const response = await post();

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'week_review_changed' });
    quiet();
  });

  it('ends the session on session_expired (AC-5)', async () => {
    nest(401, { code: 'session_expired' });

    const response = await post();

    expect(response.status).toBe(401);
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
    expect(state.jar.setCalls).toContainEqual(sessionClear);
  });

  it('answers 500 unexpected for an unknown code, with no log (AC-5)', async () => {
    nest(409, { code: 'something_else' });

    const response = await post();

    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"code":"unexpected"}');
    quiet();
  });
});
