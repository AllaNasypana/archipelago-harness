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

describe('PATCH /api/v1/goals/:id (e2e, US-03-06-api)', () => {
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

  async function caller(options: { projectArchived?: boolean } = {}) {
    const user = await createUserWithWorkspace();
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

  const patch = (token: string | undefined, id: string, body: unknown) => {
    const call = request(app.getHttpServer()).patch(`${GOALS}/${id}`);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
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

  const edit = { name: 'Jog', priority: 'P3', version: 1 };

  describe('edit (AC-1)', () => {
    it('answers 200 with the Goal details, version + 1, unchanged project, status, archive flag, progress and createdAt, no name_key', async () => {
      const user = await caller();
      const id = await seed(user, {
        description: 'Old',
        deadline: '2026-06-15',
        progress: 40,
      });
      const [before] = await goalRowsOf(user.projectId);

      const response = await patch(user.token, id, {
        ...edit,
        name: '  Jo \t g ',
        description: 'New',
        deadline: '2027-01-31',
      });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id,
        projectId: user.projectId,
        name: 'Jo g',
        description: 'New',
        priority: 'P3',
        status: 'active',
        archived: false,
        progress: 40,
        deadline: '2027-01-31',
        version: 2,
        createdAt: before!.created_at.toISOString(),
        project: { id: user.projectId, name: 'Health', archived: false },
      });
      expect(JSON.stringify(response.body)).not.toMatch(/name_?key/i);
      const [after] = await goalRowsOf(user.projectId);
      expect(after).toMatchObject({
        project_id: user.projectId,
        status: 'active',
        archived_at: null,
        progress: 40,
        version: 2,
      });
    });

    it('edits a Completed Goal and keeps it Completed', async () => {
      const user = await caller();
      const id = await seed(user, { progress: 100, status: 'completed' });

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        name: 'Jog',
        status: 'completed',
        progress: 100,
        version: 2,
      });
    });

    it('answers 200 and version + 1 for an unchanged save', async () => {
      const user = await caller();
      const id = await seed(user);

      const response = await patch(user.token, id, {
        name: 'Run',
        priority: 'P2',
        version: 1,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ name: 'Run', version: 2 });
    });

    it.each([
      ['absent', {}],
      ['null', { description: null, deadline: null }],
    ])(
      'stores %s description and deadline as NULL and GET agrees',
      async (_n, extra) => {
        const user = await caller();
        const id = await seed(user, {
          description: 'Old',
          deadline: '2026-06-15',
        });

        const response = await patch(user.token, id, { ...edit, ...extra });
        const read = await request(app.getHttpServer())
          .get(`${GOALS}/${id}`)
          .set('Authorization', `Bearer ${user.token}`);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          description: null,
          deadline: null,
        });
        expect(read.body).toEqual({ ...response.body, overdue: false });
        expect(await goalRowsOf(user.projectId)).toMatchObject([
          { description: null, deadline: null },
        ]);
      },
    );

    it('leaves the sibling Goals unchanged', async () => {
      const user = await caller();
      const id = await seed(user);
      await seed(user, { name: 'Swim', nameKey: 'swim' });
      const before = (await goalRowsOf(user.projectId)).filter(
        (row) => row.id !== id,
      );

      await patch(user.token, id, edit);

      const after = (await goalRowsOf(user.projectId)).filter(
        (row) => row.id !== id,
      );
      expect(after).toEqual(before);
    });
  });

  describe('validation (AC-2, AC-3)', () => {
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
      [
        'deadline not a date',
        { ...edit, deadline: '2026-02-30' },
        'deadline',
        'calendar_date',
      ],
    ])(
      'answers 400 on %s and changes nothing',
      async (_n, body, field, code) => {
        const user = await caller();
        const id = await seed(user);
        const before = await goalRowsOf(user.projectId);

        const response = await patch(user.token, id, body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[field]).toContain(code);
        expect(await goalRowsOf(user.projectId)).toEqual(before);
      },
    );

    it.each([
      ['projectId', V4],
      ['status', 'completed'],
      ['progress', 50],
      ['archived', true],
      ['workspaceId', V4],
    ])(
      'answers 400 whitelist_validation for the key %s and changes nothing',
      async (key, value) => {
        const user = await caller();
        const id = await seed(user);
        const before = await goalRowsOf(user.projectId);

        const response = await patch(user.token, id, { ...edit, [key]: value });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[key]).toEqual([
          'whitelist_validation',
        ]);
        expect(await goalRowsOf(user.projectId)).toEqual(before);
      },
    );

    it.each([[0], [2147483648], ['1'], [1.5], [null], [undefined]])(
      'answers 400 validation_failed on version for %j',
      async (version) => {
        const user = await caller();
        const id = await seed(user);

        const response = await patch(user.token, id, { ...edit, version });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual(['version']);
      },
    );

    it.each([
      ['not a UUID', 'abc'],
      ['35 characters', V4.slice(0, -1)],
    ])('answers 400 validation_failed for the id %s', async (_n, id) => {
      const user = await caller();

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors).toEqual({ id: ['is_uuid'] });
    });
  });

  describe('name uniqueness (AC-3)', () => {
    it.each([[' jog '], ['JOG']])(
      'answers 409 goal_name_taken for %j when Jog exists in the Project, and a repeat gets the same answer',
      async (name) => {
        const user = await caller();
        const id = await seed(user);
        await seed(user, { name: 'Jog', nameKey: 'jog' });
        const before = await goalRowsOf(user.projectId);

        for (const _attempt of [1, 2]) {
          const response = await patch(user.token, id, { ...edit, name });

          expect(response.status).toBe(409);
          expect(response.body).toEqual({
            code: 'goal_name_taken',
            fieldErrors: { name: ['goal_name_taken'] },
          });
        }
        expect(await goalRowsOf(user.projectId)).toEqual(before);
      },
    );

    it("answers 409 goal_name_taken for an archived Goal's name", async () => {
      const user = await caller();
      const id = await seed(user);
      await seed(user, { name: 'Jog', nameKey: 'jog', archived: true });

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(409);
      expect(response.body.code).toBe('goal_name_taken');
    });

    it('accepts a Name that exists in another Project of the caller', async () => {
      const user = await caller();
      const id = await seed(user);
      const other = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Work',
        nameKey: 'work',
        priority: 2,
      });
      await seed(
        { ...user, projectId: other },
        { name: 'Jog', nameKey: 'jog' },
      );

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(200);
    });

    it('accepts a change of case and apostrophe of the Goal own Name', async () => {
      const user = await caller();
      const id = await seed(user, { name: "Здоров'я", nameKey: "здоров'я" });

      const response = await patch(user.token, id, {
        ...edit,
        name: 'Здоров’я',
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ name: 'Здоров’я', version: 2 });
    });

    it('answers stale_write, not goal_name_taken, when both apply', async () => {
      const user = await caller();
      const id = await seed(user);
      await seed(user, { name: 'Jog', nameKey: 'jog' });

      const response = await patch(user.token, id, { ...edit, version: 4 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
    });
  });

  describe('state refusals (AC-4, D-03-25)', () => {
    it.each([
      ['project and Goal archived', true, true, 'project_archived'],
      ['only the Project archived', true, false, 'project_archived'],
      ['only the Goal archived', false, true, 'goal_archived'],
    ])(
      '%s: answers 409 %s without fieldErrors, with the right and with an older version, and changes nothing',
      async (_n, projectArchived, goalArchived, code) => {
        const user = await caller({ projectArchived });
        const id = await seed(user, { archived: goalArchived });
        const before = await goalRowsOf(user.projectId);

        for (const version of [1, 4]) {
          const response = await patch(user.token, id, { ...edit, version });

          expect(response.status).toBe(409);
          expect(response.body).toEqual({ code });
        }
        expect(await goalRowsOf(user.projectId)).toEqual(before);
      },
    );

    it('answers 409 stale_write without fieldErrors for an older version and changes nothing', async () => {
      const user = await caller();
      const id = await seed(user);
      const before = await goalRowsOf(user.projectId);

      const response = await patch(user.token, id, { ...edit, version: 4 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await goalRowsOf(user.projectId)).toEqual(before);
    });

    it('answers stale_write for the replay of a successful edit and applies nothing twice (AC-7)', async () => {
      const user = await caller();
      const id = await seed(user);
      expect((await patch(user.token, id, edit)).status).toBe(200);
      const after = await goalRowsOf(user.projectId);

      const response = await patch(user.token, id, edit);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await goalRowsOf(user.projectId)).toEqual(after);
      expect(after[0]!.version).toBe(2);
    });
  });

  describe('Workspace scoping and session (AC-6)', () => {
    it('answers 403 forbidden with no detail, one warn log, and leaves the row unchanged', async () => {
      const user = await caller();
      const owner = await caller();
      const id = await seed(owner, { description: 'Приватні нотатки' });
      const before = await goalRowsOf(owner.projectId);
      logs = captureLogs();
      logs.clear();

      const response = await patch(user.token, id, edit);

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

    it('answers 403, not a state error, for an archived foreign Goal with a stale version', async () => {
      const user = await caller();
      const owner = await caller({ projectArchived: true });
      const id = await seed(owner, { archived: true });

      const response = await patch(user.token, id, { ...edit, version: 9 });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
    });

    it('answers 404 goal_not_found for an unknown ID', async () => {
      const user = await caller();

      const response = await patch(user.token, randomUUID(), edit);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
    });

    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s', async (_n, token) => {
      const response = await patch(token, V4, edit);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('session_invalid');
    });
  });
});
