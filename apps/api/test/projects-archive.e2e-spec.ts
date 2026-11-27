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

describe('POST /api/v1/projects/:id/archive (e2e, US-02-05-api)', () => {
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

  const post = (
    token: string | undefined,
    id: string,
    action: string,
    body?: object,
  ) => {
    const call = request(app.getHttpServer()).post(
      `${PROJECTS}/${id}/${action}`,
    );
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body,
    );
  };
  const archive = (token: string | undefined, id: string, body?: object) =>
    post(token, id, 'archive', body);

  const seed = (
    workspaceId: string,
    options: { name?: string; nameKey?: string; archived?: boolean } = {},
  ) =>
    insertProject({
      workspaceId,
      name: options.name ?? 'Health',
      nameKey: options.nameKey ?? 'health',
      priority: 2,
      archived: options.archived,
    });

  describe('archive an Active Project (AC-1)', () => {
    it('answers 200 with the D-02-10 body, status archived, version + 1, archived_at from the Clock', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);
      const before = (await projectRowOf(id))!;

      const response = await archive(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id,
        name: 'Health',
        description: null,
        priority: 'P2',
        status: 'archived',
        version: before.version + 1,
        createdAt: before.created_at.toISOString(),
      });
      expect((await projectRowOf(id))!.archived_at).toEqual(START);
    });

    it('agrees with GET and changes no other Project of this or another Workspace', async () => {
      const user = await caller();
      const other = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const sibling = await seed(user.workspaceId, {
        name: 'Sibling',
        nameKey: 'sibling',
      });
      const foreign = await seed(other.workspaceId);
      const snapshots = [
        await projectRowOf(sibling),
        await projectRowOf(foreign),
      ];

      const response = await archive(user.token, id);
      const read = await request(app.getHttpServer())
        .get(`${PROJECTS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(read.body).toEqual(response.body);
      expect([
        await projectRowOf(sibling),
        await projectRowOf(foreign),
      ]).toEqual(snapshots);
      expect(await projectRowsOf(user.workspaceId)).toHaveLength(2);
    });

    it('ignores a request body', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);

      const response = await archive(user.token, id, {
        version: 99,
        status: 'active',
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ status: 'archived', version: 2 });
    });
  });

  describe('repeat (AC-3)', () => {
    it('answers 200 with the current Project and leaves the row unchanged, version and updated_at included', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId, { archived: true });
      const before = (await projectRowOf(id))!;

      const response = await archive(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id,
        status: 'archived',
        version: before.version,
      });
      expect(await projectRowOf(id)).toEqual(before);
    });

    it('answers 200 and the same version for the second of two archives', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);

      const first = await archive(user.token, id);
      const second = await archive(user.token, id);

      expect(second.status).toBe(200);
      expect(second.body).toEqual(first.body);
      expect((await projectRowOf(id))!.version).toBe(2);
    });
  });

  describe('names of Archived Projects (AC-4)', () => {
    it.each(['  health ', 'HEALTH'])(
      'answers 409 project_name_taken with fieldErrors.name when %j is created after Health was archived',
      async (name) => {
        const user = await caller();
        const id = await seed(user.workspaceId);
        expect((await archive(user.token, id)).status).toBe(200);

        const response = await request(app.getHttpServer())
          .post(PROJECTS)
          .set('Authorization', `Bearer ${user.token}`)
          .send({ name, priority: 'P1' });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
          code: 'project_name_taken',
          fieldErrors: { name: ['project_name_taken'] },
        });
        expect(await projectRowsOf(user.workspaceId)).toHaveLength(1);
      },
    );

    it('answers 409 project_name_taken with fieldErrors.name when another Project is renamed to HEALTH', async () => {
      const user = await caller();
      const id = await seed(user.workspaceId);
      const other = await seed(user.workspaceId, {
        name: 'Fitness',
        nameKey: 'fitness',
      });
      expect((await archive(user.token, id)).status).toBe(200);
      const before = await projectRowOf(other);

      const response = await request(app.getHttpServer())
        .patch(`${PROJECTS}/${other}`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ name: 'HEALTH', priority: 'P2', version: 1 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        code: 'project_name_taken',
        fieldErrors: { name: ['project_name_taken'] },
      });
      expect(await projectRowOf(other)).toEqual(before);
    });
  });

  describe('authorization and ID (AC-5)', () => {
    it("answers 403 forbidden for another Workspace's Project with one warn line and changes nothing", async () => {
      const user = await caller();
      const owner = await createUserWithWorkspace();
      const id = await seed(owner.workspaceId, {
        name: 'Секретний проєкт',
        nameKey: 'секретний проєкт',
        archived: false,
      });
      const before = await projectRowOf(id);
      logs = captureLogs();
      logs.clear();

      const response = await archive(user.token, id);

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

      const response = await archive(user.token, V4);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'project_not_found' });
    });

    it('answers 400 validation_failed with fieldErrors.id is_uuid for a malformed ID', async () => {
      const user = await caller();

      const response = await archive(user.token, 'not-a-uuid');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors.id).toEqual(['is_uuid']);
    });

    it('answers 401 session_invalid without a session', async () => {
      const response = await archive(undefined, V4);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('session_invalid');
    });
  });
});
