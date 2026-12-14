// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { DELETE, PATCH } from './route';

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
const nestEntry = {
  id: ID,
  date: '2026-12-03',
  durationMinutes: 90,
  note: 'Ran',
  goalId: 'g-1',
  projectId: 'p-1',
  version: 4,
  weekStart: '2026-11-30',
  weekEnd: '2026-12-06',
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
  nest(200, nestEntry);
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
    new Request(`${APP_ORIGIN}/api/contributions/${id}`, {
      method: 'PATCH',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
    { params: Promise.resolve({ id }) },
  );
const json = (value: unknown) => JSON.stringify(value);
const valid = { date: '2026-12-03', durationMinutes: 90, note: ' Ran ', version: 3 };
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];
const calledWith = () => JSON.parse(nestCall()[1].body as string) as Record<string, unknown>;

describe('PATCH /api/contributions/[id] origin (US-04-07-web AC-3)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-3)',
    async (_name, origin) => {
      const response = await patch({ origin, body: json(valid) });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(findSessionByHash).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );
});

describe('PATCH /api/contributions/[id] forwarding (AC-3)', () => {
  it('calls NestJS once at the awaited id path with the stored access token (AC-3)', async () => {
    await patch({ body: json(valid) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe(`http://localhost:3001/api/v1/contributions/${ID}`);
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body from the parsed date, durationMinutes, note and version (AC-3)', async () => {
    await patch({ body: json(valid) });

    expect(calledWith()).toEqual({
      date: '2026-12-03',
      durationMinutes: 90,
      note: 'Ran',
      version: 3,
    });
  });

  it('never lets goalId, requestId or any other browser key reach NestJS (AC-3)', async () => {
    await patch({
      body: json({
        ...valid,
        goalId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60',
        requestId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e61',
        workspaceId: 'w-1',
        id: 'other',
      }),
    });

    expect(Object.keys(calledWith()).sort()).toEqual([
      'date',
      'durationMinutes',
      'note',
      'version',
    ]);
  });

  it('sends a missing or blank Note as null (AC-3)', async () => {
    await patch({ body: json({ date: '2026-12-03', durationMinutes: 5, version: 1 }) });

    expect(calledWith()).toMatchObject({ note: null });
  });
});

describe('PATCH /api/contributions/[id] invalid body (AC-3, AC-4)', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
    ['a string', json('x')],
    ['a body without a version', json({ date: '2026-12-03', durationMinutes: 90 })],
    ['a body with version 0', json({ ...valid, version: 0 })],
  ])('answers 400 validation_failed for %s and never calls NestJS (AC-3)', async (_name, body) => {
    const response = await patch({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 400 with the first code of each failing form field (AC-4)', async () => {
    const response = await patch({
      body: json({ ...valid, date: '2026-02-30', durationMinutes: 0, note: 'a'.repeat(501) }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: {
        date: ['calendar_date'],
        durationMinutes: ['duration_range'],
        note: ['max_length'],
      },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/contributions/[id] answers (AC-3, AC-4)', () => {
  it('answers 200 with only the id, no other NestJS field and no cookie write (AC-3)', async () => {
    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it.each([
    [409, 'week_finalized'],
    [422, 'goal_not_active_on_date'],
    [422, 'date_in_future'],
  ])('maps %d %s to that status with fieldErrors.date (AC-4)', async (status, code) => {
    nest(status, { code });

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code, fieldErrors: { date: [code] } });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    [409, 'stale_write'],
    [404, 'contribution_not_found'],
    [409, 'goal_archived'],
    [409, 'project_archived'],
    [409, 'goal_completed'],
    [403, 'forbidden'],
  ])(
    'maps %d %s to that status and code with no session change (AC-4; US-05-17-web AC-6)',
    async (status, code) => {
      nest(status, { code });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('passes a NestJS 400 with fieldErrors through (AC-4)', async () => {
    nest(400, { code: 'validation_failed', fieldErrors: { note: ['max_length'] } });

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { note: ['max_length'] },
    });
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    [
      'a 400 on version',
      () => nest(400, { code: 'validation_failed', fieldErrors: { version: ['min'] } }),
    ],
    ['a malformed 200', () => nest(200, { date: 'no id' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-4)', async (_name, arrange) => {
    arrange();

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/contributions/[id] session ended (AC-5)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie (AC-5)', async () => {
    state.jar = fakeCookies();

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-5)',
    async (code) => {
      nest(401, { code });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects (AC-5)', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('PATCH /api/contributions/[id] privacy (AC-3)', () => {
  it.each([
    ['200', () => nest(200, nestEntry)],
    ['409', () => nest(409, { code: 'stale_write' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s (AC-3)', async (_name, arrange) => {
    arrange();

    const response = await patch({ body: json(valid) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

const del = ({ origin = APP_ORIGIN, id = ID }: Pick<Options, 'origin' | 'id'> = {}) =>
  DELETE(
    new Request(`${APP_ORIGIN}/api/contributions/${id}`, {
      method: 'DELETE',
      headers: { ...(origin !== null && { Origin: origin }) },
    }),
    { params: Promise.resolve({ id }) },
  );

describe('DELETE /api/contributions/[id] origin (US-04-08-web AC-4)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-4)',
    async (_name, origin) => {
      const response = await del({ origin });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(findSessionByHash).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );
});

describe('DELETE /api/contributions/[id] forwarding and answers (AC-4 to AC-7)', () => {
  it('calls NestJS once at the awaited id path with the stored access token and no body (AC-4)', async () => {
    nest(204);

    await del();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe(`http://localhost:3001/api/v1/contributions/${ID}`);
    expect(init.method).toBe('DELETE');
    expect(init.body ?? null).toBeNull();
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('answers 204 with an empty body and no cookie write (AC-4)', async () => {
    nest(204);

    const response = await del();

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it.each([
    [404, 'contribution_not_found'],
    [409, 'week_finalized'],
    [409, 'project_archived'],
    [409, 'goal_archived'],
    [409, 'goal_completed'],
    [409, 'stale_write'],
    [403, 'forbidden'],
  ])(
    'passes %d %s through as that status and code only, with no session change (AC-4 to AC-6; US-05-17-web AC-6)',
    async (status, code) => {
      nest(status, { code });

      const response = await del();

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    [
      'a 400 on the id',
      () => nest(400, { code: 'validation_failed', fieldErrors: { id: ['uuid'] } }),
    ],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-7)', async (_name, arrange) => {
    arrange();

    const response = await del();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('answers 500 unexpected and calls nothing when the route gets no context (AC-7)', async () => {
    const response = await DELETE(
      new Request(`${APP_ORIGIN}/api/contributions/${ID}`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN },
      }),
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/contributions/[id] session ended (AC-7)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie (AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await del();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-7)',
    async (code) => {
      nest(401, { code });

      const response = await del();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );
});

describe('DELETE /api/contributions/[id] privacy (AGENTS.md §7)', () => {
  it.each([
    ['204', () => nest(204)],
    ['409', () => nest(409, { code: 'stale_write' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s', async (_name, arrange) => {
    arrange();

    const response = await del();

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
