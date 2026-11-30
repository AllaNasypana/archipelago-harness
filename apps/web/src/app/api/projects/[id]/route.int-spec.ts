// @vitest-environment node
import { POST as register } from '@/app/api/auth/register/route';
import { POST as createProject } from '@/app/api/projects/route';
import { getProject } from '@/lib/api/get-project';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { PATCH } from './route';

// The real NestJS at API_BASE_URL (`fetch` is not mocked): a user is registered and Projects are
// created through the BFF routes, each AC-7 case goes through `PATCH`, the stored value is read
// back with `getProject`. Without NestJS the tests fail; they never skip.
const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));

const origin = process.env.APP_ORIGIN as string;
const run = Date.now().toString(36);

function request(path: string, method: string, body: unknown) {
  return new Request(`${origin}${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify(body),
  });
}

let projectId = '';
let otherName = '';
let version = 1;
const ownName = () => `Edit Int ${run}`;

const patch = (body: Record<string, unknown>, id = projectId) =>
  PATCH(request(`/api/projects/${id}`, 'PATCH', body), { params: Promise.resolve({ id }) });
const validBody = (overrides: Record<string, unknown> = {}) => ({
  name: ownName(),
  priority: 'P2',
  description: null,
  version,
  ...overrides,
});
async function stored() {
  const result = await getProject(projectId);
  if (!result.ok) throw new Error(`getProject failed: ${JSON.stringify(result)}`);
  return result.data;
}

beforeAll(async () => {
  state.jar = fakeCookies();
  const signedUp = await register(
    request('/api/auth/register', 'POST', {
      fullName: 'Edit Int',
      email: `edit-int-${run}@example.com`,
      password: 'Abcdef1!',
      passwordConfirmation: 'Abcdef1!',
      acceptTerms: true,
      timeZone: 'Europe/Kyiv',
      locale: 'en',
    }),
  );
  expect(signedUp.status).toBe(204);

  otherName = `Taken Int ${run}`;
  for (const name of [ownName(), otherName]) {
    const created = await createProject(
      request('/api/projects', 'POST', { name, priority: 'P2', description: null }),
    );
    expect(created.status).toBe(201);
    if (name === ownName()) projectId = ((await created.json()) as { id: string }).id;
  }
  version = (await stored()).version;
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('PATCH /api/projects/[id] against the real NestJS (integration, AC-7)', () => {
  it('renames the Project: 200 { id }, the new name and version + 1 are stored (AC-7)', async () => {
    const before = await stored();

    const response = await patch(
      validBody({ name: `Renamed Int ${run}`, version: before.version }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: projectId });
    const after = await stored();
    expect(after.name).toBe(`Renamed Int ${run}`);
    expect(after.version).toBe(before.version + 1);
    version = after.version;
  });

  it('answers 400 validation_failed with fieldErrors.name for the name "F" (AC-7)', async () => {
    const response = await patch(validBody({ name: 'F' }));

    expect(response.status).toBe(400);
    const body = (await response.json()) as { code: string; fieldErrors: { name: string[] } };
    expect(body.code).toBe('validation_failed');
    expect(body.fieldErrors.name.length).toBeGreaterThan(0);
  });

  it('answers 409 project_name_taken with fieldErrors.name for another Project name (AC-7)', async () => {
    const response = await patch(validBody({ name: otherName }));

    expect(response.status).toBe(409);
    const body = (await response.json()) as { code: string; fieldErrors: { name: string[] } };
    expect(body.code).toBe('project_name_taken');
    expect(body.fieldErrors.name.length).toBeGreaterThan(0);
  });

  it('answers 409 stale_write for an old version and stores nothing (AC-7)', async () => {
    const response = await patch(validBody({ name: `Never Saved ${run}`, version: version - 1 }));

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: 'stale_write' });
    expect((await stored()).name).toBe(`Renamed Int ${run}`);
  });

  it('never answers 500 for these valid requests (AC-7)', async () => {
    const statuses = [
      (await patch(validBody({ name: 'F' }))).status,
      (await patch(validBody({ name: otherName }))).status,
      (await patch(validBody({ version: 1 }))).status,
      (await patch(validBody({ name: `Again Int ${run}` }))).status,
    ];

    expect(statuses).not.toContain(500);
  });
});
