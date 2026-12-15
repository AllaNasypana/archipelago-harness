import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  contributionRowsOf,
  insertContribution,
} from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { insertProject } from './support/project-fixtures.js';
import { insertWeek } from './support/week-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';

const CONTRIBUTIONS = '/api/v1/contributions';
const REVISION = '/api/v1/workspace/revision';
// 2026-03-18 is a Wednesday; the week of the stored date starts on Monday 2026-03-09.
const START = new Date('2026-03-18T12:00:00.000Z');
const STORED_DATE = '2026-03-10';
const STORED_MONDAY = '2026-03-09';

describe('DELETE /api/v1/contributions/:id (e2e, US-04-08-api)', () => {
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

  /** A signed-in user (UTC) with a Project, a Goal and one stored Contribution on 2026-03-10. */
  async function seeded(
    options: {
      projectArchived?: boolean;
      goalArchived?: boolean;
      goalStatus?: 'active' | 'completed';
    } = {},
  ) {
    const user = await weekCaller(app);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      archived: options.goalArchived,
      status: options.goalStatus,
    });
    const id = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: STORED_DATE,
      durationMinutes: 15,
      note: 'First',
    });
    return { ...user, projectId, goalId, contributionId: id };
  }
  type Seeded = Awaited<ReturnType<typeof seeded>>;

  const revisionOf = async (user: Seeded): Promise<string> => {
    const response = await request(app.getHttpServer())
      .get(REVISION)
      .set('Authorization', `Bearer ${user.token}`);
    return (response.body as { revision: string }).revision;
  };

  const remove = (token: string | undefined, id: string) => {
    const call = request(app.getHttpServer()).delete(`${CONTRIBUTIONS}/${id}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const rowsOf = (user: Seeded) => contributionRowsOf(user.workspaceId);

  const finalize = (user: Seeded, monday: string) =>
    insertWeek(user.workspaceId, monday, true);

  describe('delete (AC-1)', () => {
    it('answers 204 with no body, removes the row, and the list and the total no longer include it', async () => {
      const user = await seeded();
      const query = '?from=2026-03-01&to=2026-03-31';

      const response = await remove(user.token, user.contributionId);

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(await rowsOf(user)).toEqual([]);
      const list = await getWith(app, `${CONTRIBUTIONS}${query}`, user.token);
      expect(list.body.items).toEqual([]);
      const total = await getWith(
        app,
        `${CONTRIBUTIONS}/total${query}`,
        user.token,
      );
      expect(total.body).toMatchObject({ totalMinutes: 0, count: 0 });
    });

    it('answers 409 goal_completed for a Completed Goal, the row stays and the revision is the same (AC-2, D-05-16)', async () => {
      const user = await seeded({ goalStatus: 'completed' });
      const before = await rowsOf(user);
      const revision = await revisionOf(user);

      const response = await remove(user.token, user.contributionId);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'goal_completed' });
      expect(await rowsOf(user)).toEqual(before);
      expect(await revisionOf(user)).toBe(revision);
    });

    it('removes only the addressed row', async () => {
      const user = await seeded();
      const other = await insertContribution({
        workspaceId: user.workspaceId,
        goalId: user.goalId,
        date: STORED_DATE,
        durationMinutes: 20,
      });

      await remove(user.token, user.contributionId);

      expect((await rowsOf(user)).map((row) => row.id)).toEqual([other]);
    });
  });

  describe('refusals (AC-2)', () => {
    it('answers 409 week_finalized without fieldErrors and the row stays', async () => {
      const user = await seeded();
      await finalize(user, STORED_MONDAY);
      const before = await rowsOf(user);

      const response = await remove(user.token, user.contributionId);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('answers 409 project_archived for an archived Project and the row stays', async () => {
      const user = await seeded({ projectArchived: true });
      const before = await rowsOf(user);

      const response = await remove(user.token, user.contributionId);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('answers 409 goal_archived for an archived Goal and the row stays', async () => {
      const user = await seeded({ goalArchived: true });
      const before = await rowsOf(user);

      const response = await remove(user.token, user.contributionId);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'goal_archived' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('week_finalized wins over project_archived', async () => {
      const user = await seeded({ projectArchived: true, goalArchived: true });
      await finalize(user, STORED_MONDAY);

      const response = await remove(user.token, user.contributionId);

      expect(response.body).toEqual({ code: 'week_finalized' });
    });

    it('project_archived wins over goal_archived', async () => {
      const user = await seeded({ projectArchived: true, goalArchived: true });

      const response = await remove(user.token, user.contributionId);

      expect(response.body).toEqual({ code: 'project_archived' });
    });
  });

  describe('on a Completed Goal (D-05-26, AC-3)', () => {
    it('week_finalized wins over goal_completed', async () => {
      const user = await seeded({ goalStatus: 'completed' });
      await finalize(user, STORED_MONDAY);

      const response = await remove(user.token, user.contributionId);

      expect(response.body).toEqual({ code: 'week_finalized' });
    });

    it('project_archived wins over goal_completed', async () => {
      const user = await seeded({
        goalStatus: 'completed',
        projectArchived: true,
      });

      const response = await remove(user.token, user.contributionId);

      expect(response.body).toEqual({ code: 'project_archived' });
    });

    it('goal_archived wins over goal_completed', async () => {
      const user = await seeded({
        goalStatus: 'completed',
        goalArchived: true,
      });

      const response = await remove(user.token, user.contributionId);

      expect(response.body).toEqual({ code: 'goal_archived' });
    });

    it('answers 404 contribution_not_found for an ID already deleted, not goal_completed', async () => {
      const user = await seeded();
      await remove(user.token, user.contributionId);
      await db().query(
        `UPDATE app.goals SET status = 'completed' WHERE id = $1`,
        [user.goalId],
      );

      const repeat = await remove(user.token, user.contributionId);

      expect(repeat.status).toBe(404);
      expect(repeat.body).toEqual({ code: 'contribution_not_found' });
    });

    it('answers 403 forbidden, never goal_completed, for a foreign Contribution (NFR-002)', async () => {
      const user = await seeded();
      const owner = await seeded({ goalStatus: 'completed' });
      const before = await rowsOf(owner);

      const response = await remove(user.token, owner.contributionId);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(await rowsOf(owner)).toEqual(before);
    });
  });

  describe('repeat (AC-3)', () => {
    it('answers 404 contribution_not_found for a repeated delete', async () => {
      const user = await seeded();

      const first = await remove(user.token, user.contributionId);
      const repeat = await remove(user.token, user.contributionId);

      expect(first.status).toBe(204);
      expect(repeat.status).toBe(404);
      expect(repeat.body).toEqual({ code: 'contribution_not_found' });
    });

    it('answers 404 contribution_not_found for an unknown ID', async () => {
      const user = await seeded();

      const response = await remove(user.token, randomUUID());

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'contribution_not_found' });
    });
  });

  describe('Workspace scoping, session and input (AC-4)', () => {
    it('answers 403 forbidden with no detail and one warn log (userId, contribution, id), leaving the row (ADR-011)', async () => {
      const user = await seeded();
      const owner = await seeded();
      const before = await rowsOf(owner);
      logs = captureLogs();
      logs.clear();

      const response = await remove(user.token, owner.contributionId);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(logs.entries()).toHaveLength(1);
      expect(logs.entries()[0]).toMatchObject({
        level: 'warn',
        userId: user.id,
        resourceType: 'contribution',
        resourceId: owner.contributionId,
      });
      expect(await rowsOf(owner)).toEqual(before);
    });

    it('does not reveal a foreign finalized week: answers 403, not week_finalized', async () => {
      const user = await seeded();
      const owner = await seeded();
      await finalize(owner, STORED_MONDAY);

      const response = await remove(user.token, owner.contributionId);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
    });

    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])(
      'answers 401 session_invalid with %s and the row stays',
      async (_n, token) => {
        const user = await seeded();
        const before = await rowsOf(user);

        const response = await remove(token, user.contributionId);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
        expect(await rowsOf(user)).toEqual(before);
      },
    );

    it('answers 400 validation_failed naming id for a non-UUID :id', async () => {
      const user = await seeded();

      const response = await remove(user.token, 'not-a-uuid');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors)).toEqual(['id']);
    });
  });
});
