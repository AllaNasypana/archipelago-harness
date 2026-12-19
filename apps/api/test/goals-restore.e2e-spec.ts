import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { goalRowsOf, goalTransitionsOf } from './support/goal-fixtures.js';
import {
  GOALS,
  V4,
  postGoalAction,
  seedGoal,
  signedInCaller,
  snapshotOf,
} from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';

const START = new Date('2026-01-01T00:00:00.000Z');

describe('POST /api/v1/goals/:id/restore (e2e, US-03-07-api)', () => {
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

  const restore = (token: string | undefined, id: string, body?: object) =>
    postGoalAction(app, token, id, 'restore', body);

  describe('restore (AC-2)', () => {
    it.each([
      ['Active', { status: 'active' as const, progress: 40 }],
      ['Completed', { status: 'completed' as const, progress: 100 }],
    ])(
      'answers 200 at once with archived false, status and progress kept, version + 1, one restored history row at the Clock instant for an archived %s Goal',
      async (_label, state) => {
        const user = await signedInCaller(app);
        const id = await seedGoal(user, { ...state, archived: true });
        const [before] = await goalRowsOf(user.projectId);

        const response = await restore(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id,
          archived: false,
          archivedWithProject: false,
          status: state.status,
          progress: state.progress,
          version: before!.version + 1,
          project: { id: user.projectId, name: 'Health', archived: false },
        });
        expect((await goalRowsOf(user.projectId))[0]!.archived_at).toBeNull();
        expect(await goalTransitionsOf(id)).toEqual([
          {
            kind: 'restored',
            occurred_at: START,
            workspace_id: user.workspaceId,
          },
        ]);
      },
    );

    it('agrees with GET and ignores a request body', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user, { archived: true });

      const response = await restore(user.token, id, { version: 99 });
      const read = await request(app.getHttpServer())
        .get(`${GOALS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(200);
      expect(read.body).toEqual({ ...response.body, overdue: false });
    });

    it('archives then restores one Goal: two history rows archived, restored and version 3', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user);

      expect(
        (await postGoalAction(app, user.token, id, 'archive')).status,
      ).toBe(200);
      expect((await restore(user.token, id)).status).toBe(200);

      expect((await goalTransitionsOf(id)).map((row) => row.kind)).toEqual([
        'archived',
        'restored',
      ]);
      expect((await goalRowsOf(user.projectId))[0]!.version).toBe(3);
    });
  });

  describe('under an archived Project (AC-3)', () => {
    it('answers 409 project_archived for an archived Goal and changes neither Goal nor history', async () => {
      const user = await signedInCaller(app, { projectArchived: true });
      const id = await seedGoal(user, { archived: true });
      const before = await snapshotOf(user.projectId, id);

      const response = await restore(user.token, id);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await snapshotOf(user.projectId, id)).toEqual(before);
    });
  });

  describe('repeat (AC-4)', () => {
    it.each([
      ['Active', false],
      ['archived', true],
    ])(
      'answers 200 with the current Goal and writes nothing for a non-archived Goal under an %s Project',
      async (_label, projectArchived) => {
        const user = await signedInCaller(app, { projectArchived });
        const id = await seedGoal(user);
        const before = await snapshotOf(user.projectId, id);

        const response = await restore(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id,
          archived: false,
          version: before.row!.version,
          project: { archived: projectArchived },
        });
        expect(await snapshotOf(user.projectId, id)).toEqual(before);
      },
    );
  });

  describe('authorization and ID (AC-5)', () => {
    it("answers 403 forbidden for another Workspace's Goal with one warn line and changes nothing", async () => {
      const user = await signedInCaller(app);
      const owner = await createUserWithWorkspace();
      const projectId = await insertProject({
        workspaceId: owner.workspaceId,
        name: 'Секретний проєкт',
        nameKey: 'секретний проєкт',
        priority: 1,
      });
      const id = await seedGoal(
        { workspaceId: owner.workspaceId, projectId },
        { name: 'Секретна ціль', nameKey: 'секретна ціль', archived: true },
      );
      const before = await snapshotOf(projectId, id);
      logs = captureLogs();
      logs.clear();

      const response = await restore(user.token, id);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(logs.entries()).toHaveLength(1);
      expect(logs.entries()[0]).toMatchObject({
        level: 'warn',
        userId: user.id,
        resourceType: 'goal',
        resourceId: id,
      });
      expect(logs.raw()).not.toContain('Секретна ціль');
      expect(await snapshotOf(projectId, id)).toEqual(before);
    });

    it('answers 404 goal_not_found for an unknown UUID', async () => {
      const user = await signedInCaller(app);

      const response = await restore(user.token, V4);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
    });

    it('answers 400 validation_failed with fieldErrors.id is_uuid for a malformed ID', async () => {
      const user = await signedInCaller(app);

      const response = await restore(user.token, 'not-a-uuid');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors.id).toEqual(['is_uuid']);
    });

    it('answers 401 session_invalid without a session', async () => {
      const response = await restore(undefined, V4);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('session_invalid');
    });
  });
});
