import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  createUserWithWorkspace,
  insertProject,
  projectRowOf,
  projectRowsOf,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const PROJECTS = '/api/v1/projects';
const START = new Date('2026-01-01T00:00:00.000Z');
const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

describe('PATCH /api/v1/projects/:id (e2e, US-02-04-api)', () => {
  let app: INestApplication;
  let logs: LogCapture | undefined;

  beforeAll(async () => {
    app = await createE2eApp({
      clock: new FakeClock(START),
      hasher: new FakePasswordHasher(),
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(async () => {
    logs?.restore();
    logs = undefined;
    await cleanIdentity();
  });

  async function caller() {
    const user = await createUserWithWorkspace();
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    return { ...user, token: response.body.accessToken as string };
  }

  const patch = (token: string | undefined, id: string, body: unknown) => {
    const call = request(app.getHttpServer()).patch(`${PROJECTS}/${id}`);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };

  const seed = (
    workspaceId: string,
    options: {
      name?: string;
      nameKey?: string;
      archived?: boolean;
      description?: string;
    } = {},
  ) =>
    insertProject({
      workspaceId,
      name: options.name ?? 'Health',
      nameKey: options.nameKey ?? 'health',
      priority: 2,
      archived: options.archived,
      description: options.description,
    });

  const edit = { name: 'Fitness', priority: 'P3', version: 1 };

  describe('edit (AC-1)', () => {
    it('answers 200 with the D-02-10 body, version + 1, the same id and createdAt', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId, { description: 'Old' });
      const before = (await projectRowOf(id))!;

      const response = await patch(user.token, id, {
        ...edit,
        name: '  Fit \t ness ',
        description: 'New',
      });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id,
        name: 'Fit ness',
        description: 'New',
        priority: 'P3',
        status: 'active',
        version: 2,
        createdAt: before.created_at.toISOString(),
      });
    });

    it('answers description null for an absent description and GET agrees', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId, { description: 'Old' });

      const response = await patch(user.token, id, edit);
      const read = await request(app.getHttpServer())
        .get(`${PROJECTS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(200);
      expect(response.body.description).toBeNull();
      expect(read.body).toEqual(response.body);
    });

    it('answers 200 and version + 1 for an unchanged save', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);

      const response = await patch(user.token, id, {
        name: 'Health',
        priority: 'P2',
        version: 1,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ name: 'Health', version: 2 });
    });

    it('leaves the sibling Projects unchanged', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);
      const sibling = await seed(user.workspaceId, {
        name: 'Sibling',
        nameKey: 'sibling',
      });
      const before = await projectRowOf(sibling);

      await patch(user.token, id, edit);

      expect(await projectRowOf(sibling)).toEqual(before);
      expect(await projectRowsOf(user.workspaceId)).toHaveLength(2);
    });
  });

  describe('validation and names (AC-2)', () => {
    it.each([
      ['name too short', { ...edit, name: 'A' }, 'name', 'min_length'],
      [
        'name with a control character',
        { ...edit, name: 'Al\u0000' },
        'name',
        'control_characters',
      ],
      [
        'description too long',
        { ...edit, description: 'a'.repeat(1001) },
        'description',
        'max_length',
      ],
      ['priority unknown', { ...edit, priority: 'P4' }, 'priority', 'is_in'],
    ])(
      'answers 400 on %s and changes nothing',
      async (_n, body, field, code) => {
        const user = await caller();
        const id = await seed(user.workspaceId);
        const before = await projectRowOf(id);

        const response = await patch(user.token, id, body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[field]).toContain(code);
        expect(await projectRowOf(id)).toEqual(before);
      },
    );

    it.each(['workspaceId', 'id', 'status'])(
      'answers 400 whitelist_validation for the key %s',
      async (key) => {
        const user = await caller();
        const id = await seed(user.workspaceId);

        const response = await patch(user.token, id, { ...edit, [key]: V4 });

        expect(response.status).toBe(400);
        expect(response.body.fieldErrors[key]).toContain(
          'whitelist_validation',
        );
      },
    );

    it.each([
      ['Active', false],
      ['Archived', true],
    ])(
      'answers 409 project_name_taken for the Name of another %s Project',
      async (_n, archived) => {
        const user = await caller();
        const id = await seed(user.workspaceId);
        await seed(user.workspaceId, {
          name: 'Fitness',
          nameKey: 'fitness',
          archived,
        });
        const before = await projectRowOf(id);

        const response = await patch(user.token, id, {
          ...edit,
          name: 'FITNESS',
        });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
          code: 'project_name_taken',
          fieldErrors: { name: ['project_name_taken'] },
        });
        expect(await projectRowOf(id)).toEqual(before);
      },
    );

    it('answers 200 for a rename to the own key with another case', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);

      const response = await patch(user.token, id, {
        ...edit,
        name: 'HEALTH',
      });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('HEALTH');
    });
  });

  describe('stale version (AC-3)', () => {
    it('answers 409 stale_write without fieldErrors and changes nothing', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);
      const before = await projectRowOf(id);

      const response = await patch(user.token, id, { ...edit, version: 4 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await projectRowOf(id)).toEqual(before);
    });

    it('answers stale_write, not project_name_taken, when both apply', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);
      await seed(user.workspaceId, { name: 'Fitness', nameKey: 'fitness' });

      const response = await patch(user.token, id, { ...edit, version: 4 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
    });

    it('answers stale_write for the replay of a successful edit', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);
      expect((await patch(user.token, id, edit)).status).toBe(200);

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
    });

    it.each([[0], [2147483648], ['1'], [1.5], [null], [undefined]])(
      'answers 400 validation_failed for the version %j',
      async (version) => {
        const user = await caller();
        const id = await seed(user.workspaceId);

        const response = await patch(user.token, id, { ...edit, version });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors.version).toBeDefined();
      },
    );
  });

  describe('Archived Project (AC-4)', () => {
    it.each([
      ['current', 1],
      ['stale', 7],
    ])(
      'answers 409 project_archived for the %s version and changes nothing',
      async (_n, version) => {
        const user = await caller();
        const id = await seed(user.workspaceId, { archived: true });
        const before = await projectRowOf(id);

        const response = await patch(user.token, id, { ...edit, version });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ code: 'project_archived' });
        expect(await projectRowOf(id)).toEqual(before);
      },
    );
  });

  describe('authorization (AC-5)', () => {
    it("answers 403 forbidden for another Workspace's Project with one warn line and changes nothing", async () => {
      const user = await caller();
      const owner = await createUserWithWorkspace();
      const id = await seed(owner.workspaceId, {
        name: 'Секретний проєкт',
        nameKey: 'секретний проєкт',
      });
      const before = await projectRowOf(id);
      logs = captureLogs();
      logs.clear();

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(logs.entries()).toHaveLength(1);
      expect(logs.entries()[0]).toMatchObject({
        level: 'warn',
        userId: user.id,
        resourceType: 'project',
        resourceId: id,
      });
      expect(logs.raw()).not.toContain('Секретний проєкт');
      expect(await projectRowOf(id)).toEqual(before);
    });

    it('answers 404 project_not_found for an unknown UUID', async () => {
      const user = await caller();

      const response = await patch(user.token, V4, edit);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'project_not_found' });
    });

    it('answers 400 validation_failed with fieldErrors.id is_uuid for a malformed ID', async () => {
      const user = await caller();

      const response = await patch(user.token, 'not-a-uuid', edit);

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors.id).toEqual(['is_uuid']);
    });

    it.each([
      ['a valid body', edit],
      ['an invalid body', { name: 'A' }],
    ])(
      'answers 401 session_invalid without a session and %s',
      async (_n, body) => {
        const response = await patch(undefined, V4, body);

        expect(response.status).toBe(401);
        expect(response.body.code).toBe('session_invalid');
      },
    );
  });
});
