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

describe('POST /api/v1/goals/:id/complete (e2e, US-03-08-api)', () => {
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

  const act = (token: string | undefined, id: string, body?: object) =>
    postGoalAction(app, token, id, 'complete', body);

  const foreignGoal = async () => {
    const owner = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: owner.workspaceId,
      name: 'Секретний проєкт',
      nameKey: 'секретний проєкт',
      priority: 1,
    });
    const id = await seedGoal(
      { workspaceId: owner.workspaceId, projectId },
      {
        name: 'Секретна ціль',
        nameKey: 'секретна ціль',
        status: 'active',
        progress: 100,
      },
    );
    return { projectId, id };
  };

  describe('complete (AC-1)', () => {
    it('answers 200 with status completed, progress 100, version + 1 and one completed history row at the Clock instant', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user, { progress: 100 });
      const [before] = await goalRowsOf(user.projectId);

      const response = await act(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id,
        status: 'completed',
        progress: 100,
        archived: false,
        archivedWithProject: false,
        version: before!.version + 1,
        project: { id: user.projectId, name: 'Health', archived: false },
      });
      expect((await goalRowsOf(user.projectId))[0]).toMatchObject({
        status: 'completed',
        progress: 100,
      });
      expect(await goalTransitionsOf(id)).toEqual([
        {
          kind: 'completed',
          occurred_at: START,
          workspace_id: user.workspaceId,
        },
      ]);
    });

    it('agrees with GET and ignores a request body', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user, { progress: 100 });

      const response = await act(user.token, id, { version: 99 });
      const read = await request(app.getHttpServer())
        .get(`${GOALS}/${id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(response.status).toBe(200);
      expect(read.body).toEqual({ ...response.body, overdue: false });
    });

    it('completes, reopens and completes again: history completed, reopened, completed and version 4', async () => {
      const user = await signedInCaller(app);
      const id = await seedGoal(user, { progress: 100 });

      for (const action of ['complete', 'reopen', 'complete'] as const) {
        expect((await postGoalAction(app, user.token, id, action)).status).toBe(
          200,
        );
      }

      expect((await goalTransitionsOf(id)).map((row) => row.kind)).toEqual([
        'completed',
        'reopened',
        'completed',
      ]);
      expect((await goalRowsOf(user.projectId))[0]!.version).toBe(4);
    });
  });

  describe('refusals (AC-2)', () => {
    it.each([
      ['progress 99', { progress: 99 }, false, 'goal_progress_below_100'],
      ['progress 0', { progress: 0 }, false, 'goal_progress_below_100'],
      [
        'an archived Goal',
        { progress: 100, archived: true },
        false,
        'goal_archived',
      ],
      [
        'an archived Goal below 100',
        { progress: 40, archived: true },
        false,
        'goal_archived',
      ],
      ['an archived Project', { progress: 100 }, true, 'project_archived'],
      [
        'an archived Project and an archived Goal below 100',
        { progress: 40, archived: true },
        true,
        'project_archived',
      ],
    ])(
      'answers 409 with its own code for %s and changes neither Goal nor history',
      async (_label, state, projectArchived, code) => {
        const user = await signedInCaller(app, { projectArchived });
        const id = await seedGoal(user, state);
        const before = await snapshotOf(user.projectId, id);

        const response = await act(user.token, id);

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ code });
        expect(await snapshotOf(user.projectId, id)).toEqual(before);
      },
    );
  });

  describe('repeat (AC-5)', () => {
    it.each([
      ['Active Project', false, false],
      ['archived Project', true, false],
      ['archived Goal', false, true],
      ['archived Project and archived Goal', true, true],
    ])(
      'answers 200 with the current Goal and writes nothing for a Completed Goal (%s)',
      async (_label, projectArchived, archived) => {
        const user = await signedInCaller(app, { projectArchived });
        const id = await seedGoal(user, {
          status: 'completed',
          progress: 100,
          archived,
        });
        const before = await snapshotOf(user.projectId, id);

        const response = await act(user.token, id);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id,
          status: 'completed',
          archived,
          version: before.row!.version,
          project: { archived: projectArchived },
        });
        expect(await snapshotOf(user.projectId, id)).toEqual(before);
      },
    );
  });

  describe('authorization and ID (AC-7)', () => {
    it("answers 403 forbidden for another Workspace's Goal with one warn line and changes nothing", async () => {
      const user = await signedInCaller(app);
      const { projectId, id } = await foreignGoal();
      const before = await snapshotOf(projectId, id);
      logs = captureLogs();
      logs.clear();

      const response = await act(user.token, id);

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

      const response = await act(user.token, V4);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
    });

    it('answers 400 validation_failed with fieldErrors.id is_uuid for a malformed ID', async () => {
      const user = await signedInCaller(app);

      const response = await act(user.token, 'not-a-uuid');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors.id).toEqual(['is_uuid']);
    });

    it('answers 401 session_invalid without a session', async () => {
      const response = await act(undefined, V4);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('session_invalid');
    });
  });
});
