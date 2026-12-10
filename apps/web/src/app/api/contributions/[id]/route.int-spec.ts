// @vitest-environment node
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { DELETE, PATCH } from './route';

// The session lives in `archipelago_bff_test`; NestJS is the stubbed `fetch`. Each case asserts the
// request `PATCH` sends to NestJS and the answer it maps back; proof against a real NestJS is the
// api e2e test's.
const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const ACCESS = 'ACCESS-secret-credential';
const REFRESH = 'REFRESH-secret-credential';
const apiUrl = `${process.env.API_BASE_URL}/api/v1/contributions/${ID}`;

const fetchMock = vi.fn<typeof fetch>();

/** Inserts a live session and leaves a fresh jar that carries its cookie. */
async function seed(): Promise<void> {
  state.jar = fakeCookies();
  await createSession({
    userId: USER_ID,
    accessToken: ACCESS,
    refreshToken: REFRESH,
    expiresAt: new Date(Date.now() + 86_400_000),
    accessTokenExpiresAt: new Date(Date.now() + 900_000),
  });
  const id = state.jar.setCalls.at(-1)?.[1] as string;
  state.jar = fakeCookies({ [COOKIE]: id });
}

const nest = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
const nestEntry = { id: ID, date: '2026-12-03', durationMinutes: 90, note: null, version: 4 };

const patch = (body: Record<string, unknown>) =>
  PATCH(
    new Request(`${origin}/api/contributions/${ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ID }) },
  );
const validBody = (overrides: Record<string, unknown> = {}) => ({
  date: '2026-12-03',
  durationMinutes: 90,
  note: null,
  version: 3,
  ...overrides,
});
const sessionRows = async () =>
  (
    await getPrisma().$queryRawUnsafe<{ n: number }[]>(
      'SELECT count(*)::int AS n FROM "bff"."session"',
    )
  )[0]?.n;

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
  await seed();
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('PATCH /api/contributions/[id] on a mocked NestJS (integration, US-04-07-web AC-3, AC-5)', () => {
  it('sends the PATCH with the stored Bearer and exactly the four fields, and answers 200 { id } (AC-3)', async () => {
    nest(200, nestEntry);

    const response = await patch(validBody({ goalId: 'dropped' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(apiUrl);
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
    expect(JSON.parse(init.body as string)).toEqual(validBody());
    expect(await sessionRows()).toBe(1);
  });

  it('maps a NestJS 409 week_finalized to 409 with fieldErrors.date, keeping the session (AC-4)', async () => {
    nest(409, { code: 'week_finalized' });

    const response = await patch(validBody());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      code: 'week_finalized',
      fieldErrors: { date: ['week_finalized'] },
    });
    expect(await sessionRows()).toBe(1);
  });

  it('maps a NestJS 409 stale_write to 409 with that code only (AC-4)', async () => {
    nest(409, { code: 'stale_write' });

    const response = await patch(validBody());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'stale_write' });
  });

  it('answers 400 validation_failed with fieldErrors.note for a 501-unit Note without calling NestJS (AC-4)', async () => {
    const response = await patch(validBody({ note: 'a'.repeat(501) }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { note: ['max_length'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['session_expired', 'session_invalid'])(
    'ends the session for a NestJS 401 %s: answers it, deletes the row and clears the cookie (AC-5)',
    async (code) => {
      nest(401, { code });

      const response = await patch(validBody());

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(0);
      expect(state.jar.setCalls.at(-1)).toMatchObject([COOKIE, '', { maxAge: 0 }]);
    },
  );

  it.each([
    ['200', 200, nestEntry],
    ['409 stale_write', 409, { code: 'stale_write' }],
    ['500', 500, { code: 'internal', detail: 'boom' }],
  ])('never puts a token in the %s answer (AC-3)', async (_name, status, reply) => {
    nest(status, reply);

    const response = await patch(validBody());

    expect(await response.text()).not.toMatch(new RegExp(`${ACCESS}|${REFRESH}|ACCESS|REFRESH`));
  });
});

const del = () =>
  DELETE(
    new Request(`${origin}/api/contributions/${ID}`, { method: 'DELETE', headers: { origin } }),
    { params: Promise.resolve({ id: ID }) },
  );

describe('DELETE /api/contributions/[id] on a mocked NestJS (integration, US-04-08-web AC-4, AC-7)', () => {
  it('sends a body-less DELETE with the stored Bearer and answers 204 with no body, keeping the session (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    const response = await del();

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(apiUrl);
    expect(init.method).toBe('DELETE');
    expect(init.body ?? null).toBeNull();
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
    expect(await sessionRows()).toBe(1);
  });

  it.each([
    [404, 'contribution_not_found'],
    [409, 'stale_write'],
    [409, 'week_finalized'],
  ])(
    'passes a NestJS %d %s through with that code only, keeping the session (AC-4 to AC-6)',
    async (status, code) => {
      nest(status, { code });

      const response = await del();

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(1);
    },
  );

  it.each(['session_expired', 'session_invalid'])(
    'ends the session for a NestJS 401 %s: answers it, deletes the row and clears the cookie (AC-7)',
    async (code) => {
      nest(401, { code });

      const response = await del();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(0);
      expect(state.jar.setCalls.at(-1)).toMatchObject([COOKIE, '', { maxAge: 0 }]);
    },
  );

  it('never puts a token in the 409 answer (AC-4)', async () => {
    nest(409, { code: 'stale_write' });

    const response = await del();

    expect(await response.text()).not.toMatch(new RegExp(`${ACCESS}|${REFRESH}|ACCESS|REFRESH`));
  });
});
