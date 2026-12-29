// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { GET, PUT } from './route';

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
const MARKER = 'private-answer-text';
const body = { wentWell: MARKER, didNotGoAsPlanned: '', willChangeNextWeek: '', version: 2 };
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
  nest(200, body);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const url = `${APP_ORIGIN}/api/reflections/weeks/${WEEK}/answers`;
const context = { params: Promise.resolve({ week: WEEK }) };
const get = () => GET(new Request(url), context);
const put = (sent: string = JSON.stringify(body), origin: string | null = APP_ORIGIN) =>
  PUT(
    new Request(url, {
      method: 'PUT',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body: sent,
    }),
    context,
  );
const quiet = () => {
  for (const method of ['log', 'info', 'warn', 'error'] as const) {
    expect(console[method]).not.toHaveBeenCalled();
  }
};

describe('GET answers (AC-4)', () => {
  it('answers the four fields of the week with no-store (AC-4)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(body);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/api/v1/reflections/weeks/${WEEK}/answers`,
    );
  });

  it('answers 401 and ends no session (Session)', async () => {
    nest(401, { code: 'session_expired' });

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 500 unexpected for another shape (AC-4)', async () => {
    nest(200, { wentWell: MARKER });

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"code":"unexpected"}');
    quiet();
  });
});

describe('PUT answers (AC-2, AC-3)', () => {
  it('forwards the body and answers the new version (AC-2)', async () => {
    nest(200, { ...body, version: 3 });

    const response = await put(JSON.stringify({ ...body, workspaceId: 'x' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ version: 3 });
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual(body);
    quiet();
  });

  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
  ])('answers 403 for %s with no call (AC-2)', async (_name, origin) => {
    const response = await put(undefined, origin);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['no JSON', MARKER],
    ['an answer over the limit', JSON.stringify({ ...body, wentWell: 'a'.repeat(2001) })],
    ['a control character', JSON.stringify({ ...body, wentWell: `${MARKER}\x00` })],
    ['a negative version', JSON.stringify({ ...body, version: -1 })],
  ])('answers 400 validation_failed for %s with no call (AC-2)', async (_name, sent) => {
    const response = await put(sent);

    expect(response.status).toBe(400);
    expect(await response.text()).toBe('{"code":"validation_failed"}');
    expect(fetchMock).not.toHaveBeenCalled();
    quiet();
  });

  it.each(['stale_write', 'week_finalized'])('passes 409 %s on (AC-3)', async (code) => {
    nest(409, { code });

    const response = await put();

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code });
    quiet();
  });

  it('ends the session on session_expired (Session)', async () => {
    nest(401, { code: 'session_expired' });

    const response = await put();

    expect(response.status).toBe(401);
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
    expect(state.jar.setCalls).toContainEqual(sessionClear);
  });

  it('answers 500 unexpected for an unknown code, with no answer text (AC-3)', async () => {
    nest(409, { code: 'something_else', detail: MARKER });

    const response = await put();

    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"code":"unexpected"}');
    quiet();
  });
});
