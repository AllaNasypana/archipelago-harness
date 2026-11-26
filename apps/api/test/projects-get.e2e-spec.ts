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
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const PROJECTS = '/api/v1/projects';
const START = new Date('2026-01-01T00:00:00.000Z');
const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NIL = '00000000-0000-0000-0000-000000000000';

describe('GET /api/v1/projects/:id (e2e, US-02-03-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let logs: LogCapture | undefined;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(START));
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

  const get = (token: string | undefined, id: string) => {
    const call = request(app.getHttpServer()).get(`${PROJECTS}/${id}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const seed = (
    workspaceId: string,
    options: { archived?: boolean; name?: string; description?: string } = {},
  ) =>
    insertProject({
      workspaceId,
      name: options.name ?? 'Health',
      nameKey: `key-${options.name ?? 'health'}`,
      priority: 2,
      archived: options.archived,
      description: options.description,
    });

  describe('own Project (AC-1)', () => {
    it('answers 200 with the exact D-02-10 body, no nameKey, workspaceId or Goals', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId, { description: 'Notes' });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id,
        name: 'Health',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        version: 1,
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      });
    });

    it('answers an Archived Project with status archived', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId, { archived: true });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('archived');
    });

    it('answers the same body with the lowercase id for an uppercase ID', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);

      const response = await get(user.token, id.toUpperCase());

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(id);
    });
  });

  describe('no row (AC-2)', () => {
    it.each([
      ['a v4', V4],
      ['the nil', NIL],
    ])(
      'answers 404 project_not_found for %s UUID and logs nothing',
      async (_n, id) => {
        const user = await caller();
        logs = captureLogs();
        logs.clear();

        const response = await get(user.token, id);

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ code: 'project_not_found' });
        expect(logs.entries()).toEqual([]);
      },
    );
  });

  describe("another Workspace's Project (AC-3)", () => {
    it('answers 403 forbidden and writes exactly one warn line without Workspace IDs, name or description', async () => {
      const user = await caller();
      const owner = await createUserWithWorkspace();
      const id = await seed(owner.workspaceId, {
        name: 'Секретний проєкт',
        description: 'Приватні нотатки',
      });
      logs = captureLogs();
      logs.clear();

      const response = await get(user.token, id.toUpperCase());

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(logs.entries()).toHaveLength(1);
      expect(logs.entries()[0]).toMatchObject({
        level: 'warn',
        message: 'workspace resource access refused',
        userId: user.id,
        resourceType: 'project',
        resourceId: id,
      });
      const raw = logs.raw();
      for (const secret of [
        owner.workspaceId,
        user.workspaceId,
        'Секретний проєкт',
        'Приватні нотатки',
      ]) {
        expect(raw).not.toContain(secret);
      }
    });
  });

  describe('invalid ID (AC-4)', () => {
    it.each([
      ['not a UUID', 'not-a-uuid'],
      ['a UUID missing one character', V4.slice(0, -1)],
      ['a UUID with a non-hex character', V4.replace('0b1d', '0g1d')],
    ])('answers 400 validation_failed for %s', async (_n, id) => {
      const user = await caller();

      const response = await get(user.token, id);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors).toEqual({ id: ['is_uuid'] });
    });
  });

  describe('no valid session (AC-5)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])(
      'answers 401 session_invalid with %s for a valid and a non-UUID ID',
      async (_n, token) => {
        for (const id of [V4, 'not-a-uuid']) {
          const response = await get(token, id);

          expect(response.status).toBe(401);
          expect(response.body.code).toBe('session_invalid');
          expect(response.body.fieldErrors).toBeUndefined();
        }
      },
    );
  });

  describe('no Delete (AC-6)', () => {
    it('answers 404 route_not_found for DELETE and keeps the Project readable', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);

      const response = await request(app.getHttpServer())
        .delete(`${PROJECTS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'route_not_found' });
      expect((await get(user.token, id)).status).toBe(200);
    });
  });
});
