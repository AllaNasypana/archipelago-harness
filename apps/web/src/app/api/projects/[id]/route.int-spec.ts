// @vitest-environment node
import { getProject } from '@/lib/api/get-project';
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { PATCH } from './route';

// The session lives in `archipelago_bff_test`; NestJS is the stubbed `fetch`. Each case asserts the
// request `PATCH` sends to NestJS and the answer it maps back. The read-back replies are mocked, so
// they prove the `getProject` adapter and the Bearer wiring, not stored state (that is the api
// e2e test's: apps/api/test/projects-update.e2e-spec.ts).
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
const apiUrl = `${process.env.API_BASE_URL}/api/v1/projects/${ID}`;
const START_VERSION = 3;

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

const nestProject = (overrides: Record<string, unknown> = {}) => ({
  id: ID,
  name: 'Original',
  description: null,
  priority: 'P2',
  status: 'active',
  version: START_VERSION,
  createdAt: '2026-11-01T10:00:00.000Z',
  ...overrides,
});

const nest = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

const patch = (body: Record<string, unknown>) =>
  PATCH(
    new Request(`${origin}/api/projects/${ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ID }) },
  );

const validBody = (overrides: Record<string, unknown> = {}) => ({
  name: 'Renamed',
  priority: 'P2',
  description: null,
  version: START_VERSION,
  ...overrides,
});

/** The first `fetch` call is the PATCH to NestJS with the stored Bearer and exactly these fields. */
function sentToNest(expected: Record<string, unknown>) {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe(apiUrl);
  expect(init.method).toBe('PATCH');
  expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
  expect(JSON.parse(init.body as string)).toEqual(expected);
}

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

describe('PATCH /api/projects/[id] on a mocked NestJS (integration, AC-1)', () => {
  it('renames the Project: sends the PATCH, answers 200 { id } and reads the new name back (AC-2)', async () => {
    nest(200, nestProject({ name: 'Renamed', version: START_VERSION + 1 }));
    nest(200, nestProject({ name: 'Renamed', version: START_VERSION + 1 }));

    const response = await patch(validBody());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    sentToNest({ name: 'Renamed', description: null, priority: 'P2', version: START_VERSION });

    const read = await getProject(ID);

    expect(read).toMatchObject({
      ok: true,
      data: { name: 'Renamed', version: START_VERSION + 1 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe(apiUrl);
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
  });

  it('answers 400 validation_failed with fieldErrors.name for the name "F" without calling NestJS (AC-3)', async () => {
    const response = await patch(validBody({ name: 'F' }));

    expect(response.status).toBe(400);
    const body = (await response.json()) as { code: string; fieldErrors: { name: string[] } };
    expect(body.code).toBe('validation_failed');
    expect(body.fieldErrors.name.length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a NestJS 409 project_name_taken to 409 with fieldErrors.name (AC-4)', async () => {
    nest(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } });

    const response = await patch(validBody({ name: 'Taken' }));

    sentToNest({ name: 'Taken', description: null, priority: 'P2', version: START_VERSION });
    expect(response.status).toBe(409);
    const body = (await response.json()) as { code: string; fieldErrors: { name: string[] } };
    expect(body.code).toBe('project_name_taken');
    expect(body.fieldErrors.name.length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('maps a NestJS 409 stale_write to 409 without fieldErrors and reads the unchanged Project back (AC-5)', async () => {
    nest(409, { code: 'stale_write' });
    nest(200, nestProject({ name: 'Original', version: START_VERSION }));

    const response = await patch(validBody({ name: 'Never Saved', version: START_VERSION - 1 }));

    sentToNest({
      name: 'Never Saved',
      description: null,
      priority: 'P2',
      version: START_VERSION - 1,
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'stale_write' });

    const read = await getProject(ID);

    expect(read).toMatchObject({
      ok: true,
      data: { name: 'Original', version: START_VERSION },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['200', 200, nestProject({ name: 'Again', version: START_VERSION + 1 })],
    [
      '400 validation_failed',
      400,
      { code: 'validation_failed', fieldErrors: { name: ['max_length'] } },
    ],
    [
      '409 project_name_taken',
      409,
      { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } },
    ],
    ['409 stale_write', 409, { code: 'stale_write' }],
  ])('never answers 500 when NestJS replies %s (AC-6)', async (_name, status, reply) => {
    nest(status, reply);

    const response = await patch(validBody({ name: 'Again' }));

    expect(response.status).not.toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
