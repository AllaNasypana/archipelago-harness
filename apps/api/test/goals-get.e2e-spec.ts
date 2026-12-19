import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { goalRowsOf, insertGoal } from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const GOALS = '/api/v1/goals';
const START = new Date('2026-01-01T00:00:00.000Z');
const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

describe('GET /api/v1/goals/:id (e2e, US-03-02-api)', () => {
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

  /** A user with a Workspace, an Active Project and a real access token from sign-in. */
  async function caller(
    options: { projectArchived?: boolean; withTimeZone?: boolean } = {},
  ) {
    const user = await createUserWithWorkspace({
      withTimeZone: options.withTimeZone,
    });
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    return { ...user, projectId, token: response.body.accessToken as string };
  }

  const get = (token: string | undefined, id: string) => {
    const call = request(app.getHttpServer()).get(`${GOALS}/${id}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const seed = (
    user: { workspaceId: string; projectId: string },
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId: user.workspaceId,
      projectId: user.projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      ...options,
    });

  describe('own Goal (AC-1)', () => {
    it('answers 200 with the D-03-15 fields and the nested Project, no name_key', async () => {
      const user = await caller();
      const id = await seed(user, {
        description: 'Notes',
        deadline: '2026-06-15',
      });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id,
        projectId: user.projectId,
        name: 'Run',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        archived: false,
        archivedWithProject: false,
        progress: 0,
        deadline: '2026-06-15',
        version: 1,
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
        project: { id: user.projectId, name: 'Health', archived: false },
        overdue: false,
      });
      expect(response.body.project.id).toBe(response.body.projectId);
      expect(JSON.stringify(response.body)).not.toMatch(/name_?key/i);
    });

    it('answers null Description and null Deadline as null', async () => {
      const user = await caller();
      const id = await seed(user);

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body.description).toBeNull();
      expect(response.body.deadline).toBeNull();
    });

    it('changes nothing: the row is the same after the read', async () => {
      const user = await caller();
      const id = await seed(user);
      const before = await goalRowsOf(user.projectId);

      await get(user.token, id);

      expect(await goalRowsOf(user.projectId)).toEqual(before);
      expect(before.map((row) => row.id)).toEqual([id]);
    });
  });

  describe('status (AC-2)', () => {
    it('keeps an Active Goal seeded at 100% progress Active', async () => {
      const user = await caller();
      const id = await seed(user, { progress: 100 });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ progress: 100, status: 'active' });
    });

    it('answers a Completed Goal as completed', async () => {
      const user = await caller();
      const id = await seed(user, { progress: 100, status: 'completed' });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        progress: 100,
        status: 'completed',
      });
    });
  });

  describe('archive states (AC-3)', () => {
    it('answers an Archived Goal with archived true and its own status', async () => {
      const user = await caller();
      const id = await seed(user, { archived: true });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        archived: true,
        archivedWithProject: false,
        status: 'active',
        project: { archived: false },
      });
    });

    it('answers a Goal that is not archived with archived false and archivedWithProject false (AC-2, US-06-23-api)', async () => {
      const user = await caller();
      const id = await seed(user);

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        archived: false,
        archivedWithProject: false,
      });
    });

    it('answers a Goal archived with its Project with archived true and archivedWithProject true (AC-1, US-06-23-api)', async () => {
      const user = await caller({ withTimeZone: true });
      const id = await seed(user);
      const archive = await request(app.getHttpServer())
        .post(`/api/v1/projects/${user.projectId}/archive`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(archive.status).toBe(200);

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        archived: true,
        archivedWithProject: true,
        project: { archived: true },
      });
    });

    it('answers a Goal under an Archived Project with archived false and project.archived true', async () => {
      const user = await caller({ projectArchived: true });
      const id = await seed(user);

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body.archived).toBe(false);
      expect(response.body.project).toEqual({
        id: user.projectId,
        name: 'Health',
        archived: true,
      });
    });
  });

  describe('Workspace scoping and ID (AC-4)', () => {
    it('answers 403 forbidden with no Goal data, one warn log, and leaves the row unchanged', async () => {
      const user = await caller();
      const owner = await caller();
      const id = await seed(owner, { description: 'Приватні нотатки' });
      const before = await goalRowsOf(owner.projectId);
      logs = captureLogs();
      logs.clear();

      const response = await get(user.token, id);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(logs.entries()).toHaveLength(1);
      expect(logs.entries()[0]).toMatchObject({
        level: 'warn',
        userId: user.id,
        resourceType: 'goal',
        resourceId: id,
      });
      expect(logs.raw()).not.toContain('Приватні нотатки');
      expect(await goalRowsOf(owner.projectId)).toEqual(before);
    });

    it('answers 404 goal_not_found for an unknown ID and logs nothing', async () => {
      const user = await caller();
      logs = captureLogs();
      logs.clear();

      const response = await get(user.token, randomUUID());

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
      expect(logs.entries()).toEqual([]);
    });

    it.each([
      ['not a UUID', 'abc'],
      ['35 characters', V4.slice(0, -1)],
    ])('answers 400 validation_failed for %s', async (_n, id) => {
      const user = await caller();

      const response = await get(user.token, id);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors).toEqual({ id: ['is_uuid'] });
    });

    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s', async (_n, token) => {
      const response = await get(token, V4);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('session_invalid');
    });
  });

  // START is 2026-01-01 UTC and the fixture Workspace is in UTC, so "today" is 2026-01-01.
  describe('overdue (US-03-12-api)', () => {
    const PAST = '2025-12-31';

    it.each([
      ['an Active Goal in an Active Project', false],
      ['an Active Goal in an Archived Project', true],
    ])(
      'answers overdue true for %s with a Deadline before today (AC-1)',
      async (_label, projectArchived) => {
        const user = await caller({ projectArchived });
        const id = await seed(user, { deadline: PAST });

        const response = await get(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body.overdue).toBe(true);
      },
    );

    it.each([
      ['the Deadline is today', { deadline: '2026-01-01' }],
      ['the Deadline is in the future', { deadline: '2026-01-02' }],
      ['there is no Deadline', {}],
      [
        'the Goal is Completed',
        { deadline: PAST, status: 'completed' as const, progress: 100 },
      ],
      ['the Goal is archived', { deadline: PAST, archived: true }],
      [
        'the Goal is Completed and archived',
        {
          deadline: PAST,
          status: 'completed' as const,
          progress: 100,
          archived: true,
        },
      ],
    ])(
      'answers overdue false, present and not null, when %s (AC-2)',
      async (_label, options) => {
        const user = await caller();
        const id = await seed(user, options);

        const response = await get(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('overdue', false);
      },
    );

    it('follows the Clock: the same Goal turns overdue after local midnight (AC-4)', async () => {
      clock.set(new Date('2026-01-01T23:59:00.000Z'));
      const user = await caller();
      const id = await seed(user, { deadline: '2026-01-01' });
      expect((await get(user.token, id)).body.overdue).toBe(false);

      clock.set(new Date('2026-01-02T00:01:00.000Z'));

      expect((await get(user.token, id)).body.overdue).toBe(true);
    });

    it('changes nothing: the row is the same after two reads and the response agrees with it (AC-3)', async () => {
      const user = await caller();
      const id = await seed(user, { deadline: PAST });
      const before = await goalRowsOf(user.projectId);

      const first = await get(user.token, id);
      const second = await get(user.token, id);

      const after = await goalRowsOf(user.projectId);
      expect(after).toEqual(before);
      expect(first.body.overdue).toBe(true);
      expect(second.body).toEqual(first.body);
      expect(second.body).toMatchObject({
        status: after[0]!.status,
        archived: after[0]!.archived_at !== null,
        version: after[0]!.version,
      });
    });

    it('keeps answering 403 and 404 for a Workspace without a timezone entry (AC-6)', async () => {
      const user = await caller({ withTimeZone: false });
      const owner = await caller();
      const id = await seed(owner, { deadline: PAST });

      const foreign = await get(user.token, id);
      const unknown = await get(user.token, randomUUID());

      expect(foreign.status).toBe(403);
      expect(foreign.body).toEqual({ code: 'forbidden' });
      expect(unknown.status).toBe(404);
      expect(unknown.body).toEqual({ code: 'goal_not_found' });
    });

    it('answers 500 internal_error without Goal data for a Workspace without a timezone entry (AC-7)', async () => {
      const user = await caller({ withTimeZone: false });
      const id = await seed(user, { name: 'Secret goal', deadline: PAST });

      const response = await get(user.token, id);

      expect(response.status).toBe(500);
      expect(response.body.code).toBe('internal_error');
      expect(JSON.stringify(response.body)).not.toContain('Secret goal');
      expect(response.body).not.toHaveProperty('overdue');
    });
  });

  describe('no Delete (AC-5)', () => {
    it('answers 404 route_not_found for DELETE and keeps the Goal readable', async () => {
      const user = await caller();
      const id = await seed(user);

      const response = await request(app.getHttpServer())
        .delete(`${GOALS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'route_not_found' });
      expect((await get(user.token, id)).status).toBe(200);
    });
  });
});
