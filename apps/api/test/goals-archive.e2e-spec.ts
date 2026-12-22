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

describe('POST /api/v1/goals/:id/archive (e2e, US-03-07-api)', () => {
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

  const archive = (token: string | undefined, id: string, body?: object) =>
    postGoalAction(app, token, id, 'archive', body);

  describe('archive (AC-1)', () => {
    it.each([
      ['Active', { status: 'active' as const, progress: 40 }],
      ['Completed', { status: 'completed' as const, progress: 100 }],
    ])(
      'answers 200 with the Goal details, archived true, status and progress kept, version + 1, one archived history row at the Clock instant for an %s Goal',
      async (_label, state) => {
        const user = await signedInCaller(app);
        const id = await seedGoal(user, {
          ...state,
          description: 'Old',
          deadline: '2026-06-15',
        });
        const [before] = await goalRowsOf(user.projectId);

        const response = await archive(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          id,
          projectId: user.projectId,
          name: 'Run',
          description: 'Old',
          priority: 'P2',
          status: state.status,
          archived: true,
          archivedWithProject: false,
          progress: state.progress,
          deadline: '2026-06-15',
          version: 2,
          createdAt: before!.created_at.toISOString(),
          project: { id: user.projectId, name: 'Health', archived: false },
        });
        expect(await goalTransitionsOf(id)).toEqual([
          {
            kind: 'archived',
            occurred_at: START,
            workspace_id: user.workspaceId,
          },
        ]);
        expect((await goalRowsOf(user.projectId))[0]!.archived_at).toEqual(
          START,
        );
        expect(
          (await goalRowsOf(user.projectId))[0]!.archived_with_project,
        ).toBe(response.body.archivedWithProject);
      },
    );

    it('carries no overdue key in the response for a Goal whose Deadline is past (US-03-12-api AC-5, D-03-34)', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user, { deadline: '2025-12-31' });

      const response = await archive(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).not.toHaveProperty('overdue');
    });

    it('agrees with GET and ignores a request body', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user);

      const response = await archive(user.token, id, {
        version: 99,
        status: 'completed',
      });
      const read = await request(app.getHttpServer())
        .get(`${GOALS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(200);
      expect(read.body).toEqual({ ...response.body, overdue: false });
      expect(response.body).toMatchObject({ version: 2, status: 'active' });
    });
  });

  describe('under an archived Project (AC-3)', () => {
    it('answers 409 project_archived for a non-archived Goal and changes neither Goal nor history', async () => {
      const user = await signedInCaller(app, { projectArchived: true });
      const id = await seedGoal(user);
      const before = await snapshotOf(user.projectId, id);

      const response = await archive(user.token, id);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await snapshotOf(user.projectId, id)).toEqual(before);
    });

    it('keeps an independently archived Goal archived when its Project is archived and restored; no Goal changes (PRJ-AC-025, PRJ-AC-032, GOAL-AC-35)', async () => {
      const user = await signedInCaller(app);
      const kept = await seedGoal(user, { archived: true });
      const other = await seedGoal(user, {
        name: 'Swim',
        nameKey: 'swim',
        status: 'completed',
        progress: 100,
      });
      const before = await goalRowsOf(user.projectId);
      const projects = `/api/v1/projects/${user.projectId}`;
      const as = (path: string) =>
        request(app.getHttpServer())
          .post(`${projects}/${path}`)
          .set('Authorization', `Bearer ${user.token}`);
      const keptBefore = before.find((row) => row.id === kept);

      expect((await as('archive')).status).toBe(200);
      expect((await as('restore')).status).toBe(200);

      const after = await goalRowsOf(user.projectId);
      expect(after.find((row) => row.id === kept)).toEqual(keptBefore);
      expect(after.find((row) => row.id === other)).toMatchObject({
        archived_at: null,
        archived_with_project: false,
        status: 'completed',
        progress: 100,
        version: 3,
      });
      expect(after.map((row) => [row.id, row.archived_at !== null])).toEqual(
        before.map((row) => [row.id, row.id === kept]),
      );
      expect(await goalTransitionsOf(kept)).toEqual([]);
      expect((await goalTransitionsOf(other)).map((row) => row.kind)).toEqual([
        'archived',
        'restored',
      ]);
    });
  });

  describe('repeat (AC-4)', () => {
    it.each([
      ['Active', false],
      ['archived', true],
    ])(
      'answers 200 with the current Goal and writes nothing for a Goal already archived under an %s Project',
      async (_label, projectArchived) => {
        const user = await signedInCaller(app, { projectArchived });
        const id = await seedGoal(user, { archived: true });
        const before = await snapshotOf(user.projectId, id);

        const response = await archive(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id,
          archived: true,
          version: before.row!.version,
          project: { archived: projectArchived },
        });
        expect(await snapshotOf(user.projectId, id)).toEqual(before);
      },
    );

    it('answers 200 and the same version for the second of two archives, with one history row', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user);

      const first = await archive(user.token, id);
      const second = await archive(user.token, id);

      expect(second.status).toBe(200);
      expect(second.body).toEqual(first.body);
      expect((await goalRowsOf(user.projectId))[0]!.version).toBe(2);
      expect(await goalTransitionsOf(id)).toHaveLength(1);
    });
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
        { name: 'Секретна ціль', nameKey: 'секретна ціль', archived: false },
      );
      const before = await snapshotOf(projectId, id);
      logs = captureLogs();
      logs.clear();

      const response = await archive(user.token, id);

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

      const response = await archive(user.token, V4);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
    });

    it('answers 400 validation_failed with fieldErrors.id is_uuid for a malformed ID', async () => {
      const user = await signedInCaller(app);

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

    it('has no delete route for a Goal', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user);

      const response = await request(app.getHttpServer())
        .delete(`${GOALS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(404);
      expect(await goalRowsOf(user.projectId)).toHaveLength(1);
    });
  });
});
