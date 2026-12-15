// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { PATCH } from './route';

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
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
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
const nestGoal = {
  id: ID,
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: '2026-06-15',
  version: 4,
  createdAt: '2026-11-26T10:00:00.000Z',
  projectId: 'p-1',
  project: { id: 'p-1', name: 'Health', archived: false },
};
const fetchMock = vi.fn<typeof fetch>();
const nest = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: SESSION_ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  fetchMock.mockReset();
  nest(200, nestGoal);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Options = { origin?: string | null; body?: string; id?: string };
const patch = ({ origin = APP_ORIGIN, body, id = ID }: Options = {}) =>
  PATCH(
    new Request(`${APP_ORIGIN}/api/goals/${id}/progress`, {
      method: 'PATCH',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
    { params: Promise.resolve({ id }) },
  );
const json = (value: unknown) => JSON.stringify(value);
const valid = { progress: 70, note: 'Long run', version: 3 };
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];
const calledWith = () => JSON.parse(nestCall()[1].body as string) as Record<string, unknown>;
const quiet = () => {
  for (const method of ['log', 'info', 'warn', 'error'] as const) {
    expect(console[method]).not.toHaveBeenCalled();
  }
};

describe('PATCH /api/goals/[id]/progress origin (US-05-02-web AC-6)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s and does nothing else', async (_name, origin) => {
    const response = await patch({ origin, body: json(valid) });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(findSessionByHash).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});

describe('PATCH /api/goals/[id]/progress forwarding (AC-6)', () => {
  it('calls NestJS once at the awaited id progress path with the stored access token', async () => {
    await patch({ body: json(valid) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}/progress`);
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body as progress, note and version and drops every other key', async () => {
    await patch({
      body: json({ ...valid, status: 'completed', projectId: 'p-9', id: 'other', requestId: 'r' }),
    });

    expect(calledWith()).toEqual({ progress: 70, note: 'Long run', version: 3 });
  });

  it('sends an absent note as null and a note trimmed, a blank one as null (US-05-06-web AC-5, C1)', async () => {
    await patch({ body: json({ progress: 5, version: 1 }) });
    expect(calledWith()).toEqual({ progress: 5, note: null, version: 1 });

    fetchMock.mockClear();
    await patch({ body: json({ progress: 5, note: '  spaced \n', version: 1 }) });
    expect(calledWith()).toEqual({ progress: 5, note: 'spaced', version: 1 });

    fetchMock.mockClear();
    await patch({ body: json({ progress: 5, note: '   ', version: 1 }) });
    expect(calledWith()).toEqual({ progress: 5, note: null, version: 1 });
  });

  it('sends a null note as null and a boundary progress of 0 and 100', async () => {
    await patch({ body: json({ progress: 0, note: null, version: 1 }) });
    expect(calledWith()).toEqual({ progress: 0, note: null, version: 1 });

    fetchMock.mockClear();
    await patch({ body: json({ progress: 100, note: null, version: 2147483647 }) });
    expect(calledWith()).toEqual({ progress: 100, note: null, version: 2147483647 });
  });
});

describe('PATCH /api/goals/[id]/progress invalid body (AC-6)', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
    ['a string', json('x')],
    ['a fractional progress', json({ ...valid, progress: 1.5 })],
    ['a progress of 101', json({ ...valid, progress: 101 })],
    ['a progress of -1', json({ ...valid, progress: -1 })],
    ['a string progress', json({ ...valid, progress: '5' })],
    ['no progress', json({ note: null, version: 1 })],
    ['a numeric note', json({ ...valid, note: 5 })],
    ['a note over 500 units', json({ ...valid, note: 'x'.repeat(501) })],
    ['a note with a control character', json({ ...valid, note: 'a\u0000b' })],
    ['no version', json({ progress: 5, note: null })],
    ['version 0', json({ ...valid, version: 0 })],
    ['version 2147483648', json({ ...valid, version: 2147483648 })],
    ['a fractional version', json({ ...valid, version: 1.5 })],
  ])('answers 400 validation_failed for %s and never calls NestJS', async (_name, body) => {
    const response = await patch({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/goals/[id]/progress answers (AC-6, C1)', () => {
  it('answers 200 with only the id, no other NestJS field and no cookie write', async () => {
    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    quiet();
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    [
      'a 400 with another field',
      () => nest(400, { code: 'validation_failed', fieldErrors: { version: ['min'] } }),
    ],
    ['a 400 without field errors', () => nest(400, { code: 'validation_failed' })],
    ['a 422 goal_progress_unchanged', () => nest(422, { code: 'goal_progress_unchanged' })],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 404', () => nest(404, { code: 'goal_not_found' })],
    ['a 409 week_finalized', () => nest(409, { code: 'week_finalized' })],
    ['a 422', () => nest(422, { code: 'progress_locked' })],
    ['a malformed 200', () => nest(200, { name: 'no id' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'answers 500 unexpected for %s, with no NestJS text and the session kept',
    async (_n, arrange) => {
      arrange();

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
      quiet();
    },
  );
});

describe('PATCH /api/goals/[id]/progress 409 answers (US-05-03-web AC-1, AC-3)', () => {
  it.each(['stale_write', 'goal_completed', 'goal_archived', 'project_archived'])(
    'answers 409 { code: %s } and keeps the session',
    async (code) => {
      nest(409, { code, detail: 'secret stack' });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
      quiet();
    },
  );
});

describe('PATCH /api/goals/[id]/progress field errors (US-05-06-web AC-6, ADR-008)', () => {
  it.each([['is_int'], ['min'], ['max']])(
    'answers 400 with progress_range for the api progress code %s',
    async (code) => {
      nest(400, { code: 'validation_failed', fieldErrors: { progress: [code] } });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        code: 'validation_failed',
        fieldErrors: { progress: ['progress_range'] },
      });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      quiet();
    },
  );

  it('keeps the note codes and answers both fields together', async () => {
    nest(400, {
      code: 'validation_failed',
      fieldErrors: { progress: ['min'], note: ['max_length', 'control_characters'] },
    });

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { progress: ['progress_range'], note: ['max_length', 'control_characters'] },
    });
  });
});

describe('PATCH /api/goals/[id]/progress session ended (AC-6)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie', async () => {
    state.jar = fakeCookies();

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie',
    async (code) => {
      nest(401, { code });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('PATCH /api/goals/[id]/progress privacy (AC-6)', () => {
  it.each([
    ['200', () => nest(200, nestGoal)],
    ['409', () => nest(409, { code: 'stale_write' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s', async (_name, arrange) => {
    arrange();

    const response = await patch({ body: json(valid) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    quiet();
  });
});
