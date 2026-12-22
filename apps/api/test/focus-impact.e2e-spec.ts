import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { postGoalAction } from './support/goal-transition-e2e.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { weekRowsOf } from './support/week-fixtures.js';
import { planRowsOf, seedGoals } from './support/weekly-plan-fixtures.js';

const IMPACT = '/api/v1/focus/impact';
const PLANS = '/api/v1/focus/plans';
const START = new Date('2026-03-18T12:00:00.000Z');
const CURRENT = { weekStart: '2026-03-16', weekEnd: '2026-03-22' };
const SECOND = { weekStart: '2026-03-23', weekEnd: '2026-03-29' };
const THIRD = { weekStart: '2026-03-30', weekEnd: '2026-04-05' };
const PLANNED = [CURRENT.weekStart, SECOND.weekStart, THIRD.weekStart];

describe('GET /api/v1/focus/impact/... (e2e, US-06-21-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;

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
  afterEach(cleanIdentity);

  const projectImpact = (token: string | undefined, id: string) =>
    getWith(app, `${IMPACT}/project-archive/${id}`, token);
  const archiveImpact = (token: string | undefined, id: string) =>
    getWith(app, `${IMPACT}/goal-archive/${id}`, token);
  const completionImpact = (token: string | undefined, id: string) =>
    getWith(app, `${IMPACT}/goal-completion/${id}`, token);
  async function confirm(token: string, week: string, goalIds: string[]) {
    const response = await request(app.getHttpServer())
      .post(`${PLANS}/${week}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        version: 0,
        goals: goalIds.map((goalId) => ({
          goalId,
          plannedAttention: Math.floor(100 / goalIds.length),
        })),
      });
    expect(response.status).toBe(201);
    return response;
  }
  const archive = (token: string, goalId: string) =>
    postGoalAction(app, token, goalId, 'archive');
  /** A Goal completes at 100 % progress only. */
  async function complete(token: string, goalId: string) {
    await db().query('UPDATE app.goals SET progress = 100 WHERE id = $1', [
      goalId,
    ]);
    return postGoalAction(app, token, goalId, 'complete');
  }

  /** The weeks whose Current Plan marks the Goal as a cause of Needs Review, ascending. */
  async function weeksCausedBy(token: string, goalId: string) {
    const weeks: string[] = [];
    for (const week of PLANNED) {
      const response = await getWith(app, `${PLANS}/${week}`, token);
      const rows: { goalId: string; causesNeedsReview: boolean }[] =
        response.body.plan?.goals ?? [];
      if (rows.some((row) => row.goalId === goalId && row.causesNeedsReview)) {
        weeks.push(week);
      }
    }
    return weeks;
  }

  async function seeded(
    count = 2,
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  describe('the answers (AC-1..AC-4)', () => {
    it('answers the Goal count and the weeks of an Active Project, no-store, with exactly its keys and no version (AC-1)', async () => {
      const user = await seeded();
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, CURRENT.weekStart, [a]);
      await confirm(user.token, THIRD.weekStart, [a, b]);

      const response = await projectImpact(user.token, user.projectId);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({ goalCount: 2, weeks: [CURRENT, THIRD] });
    });

    it('counts the Goals of a Project that no plan holds and names no week (AC-1, AC-4)', async () => {
      const user = await seeded(3);

      const response = await projectImpact(user.token, user.projectId);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ goalCount: 3, weeks: [] });
    });

    it('answers the weeks of a Goal that archiving it turns into a cause, and the answer equals the plan read after the real archive (AC-2)', async () => {
      const user = await seeded();
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, CURRENT.weekStart, [a, b]);
      await confirm(user.token, SECOND.weekStart, [b]);
      await confirm(user.token, THIRD.weekStart, [a]);

      const response = await archiveImpact(user.token, a);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({ weeks: [CURRENT, THIRD] });
      expect((await archive(user.token, a)).status).toBe(200);
      expect(await weeksCausedBy(user.token, a)).toEqual(
        response.body.weeks.map(
          (week: { weekStart: string }) => week.weekStart,
        ),
      );
    });

    it('leaves the week of the Goal completion out while it stands and names the later weeks, as the plan read after the archive shows (AC-2, WF-AC-42)', async () => {
      const user = await seeded();
      const [a] = user.goalIds as [string];
      await confirm(user.token, CURRENT.weekStart, [a]);
      await confirm(user.token, THIRD.weekStart, [a]);
      expect((await complete(user.token, a)).status).toBe(200);

      const response = await archiveImpact(user.token, a);

      expect(response.body).toEqual({ weeks: [THIRD] });
      expect((await archive(user.token, a)).status).toBe(200);
      expect(await weeksCausedBy(user.token, a)).toEqual([THIRD.weekStart]);
    });

    it('answers the future weeks of an Active Goal and that it stays in the current week, as the plan read after the real completion shows (AC-3)', async () => {
      const user = await seeded();
      const [a] = user.goalIds as [string];
      await confirm(user.token, CURRENT.weekStart, [a]);
      await confirm(user.token, SECOND.weekStart, [a]);
      await confirm(user.token, THIRD.weekStart, [a]);

      const response = await completionImpact(user.token, a);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        weeks: [SECOND, THIRD],
        staysInCurrentWeek: true,
      });
      expect((await complete(user.token, a)).status).toBe(200);
      expect(await weeksCausedBy(user.token, a)).toEqual([
        SECOND.weekStart,
        THIRD.weekStart,
      ]);
    });

    it('says the Goal does not stay in the current week when its plan is a future one (AC-3)', async () => {
      const user = await seeded();
      const [a] = user.goalIds as [string];
      await confirm(user.token, THIRD.weekStart, [a]);

      const response = await completionImpact(user.token, a);

      expect(response.body).toEqual({
        weeks: [THIRD],
        staysInCurrentWeek: false,
      });
    });

    it('answers empty weeks, 0 and false when nothing applies, also for an archived Goal (AC-4)', async () => {
      const user = await seeded(1);
      const [a] = user.goalIds as [string];

      const completion = await completionImpact(user.token, a);
      const archiveRead = await archiveImpact(user.token, a);

      expect(completion.body).toEqual({ weeks: [], staysInCurrentWeek: false });
      expect(archiveRead.body).toEqual({ weeks: [] });
      expect((await archive(user.token, a)).status).toBe(200);
      expect((await archiveImpact(user.token, a)).body).toEqual({ weeks: [] });
    });

    it('writes nothing and creates no week row (AC-4)', async () => {
      const user = await seeded();
      const [a] = user.goalIds as [string];
      await confirm(user.token, THIRD.weekStart, [a]);
      const plans = await planRowsOf(user.workspaceId);
      const weeks = await weekRowsOf(user.workspaceId);

      const responses = [
        await projectImpact(user.token, user.projectId),
        await archiveImpact(user.token, a),
        await completionImpact(user.token, a),
      ];

      expect(responses.map((response) => response.status)).toEqual([
        200, 200, 200,
      ]);

      expect(await planRowsOf(user.workspaceId)).toEqual(plans);
      expect(await weekRowsOf(user.workspaceId)).toEqual(weeks);
    });
  });

  describe('refusals (AC-5)', () => {
    const routes = [
      ['project-archive', 'project_not_found', projectImpact],
      ['goal-archive', 'goal_not_found', archiveImpact],
      ['goal-completion', 'goal_not_found', completionImpact],
    ] as const;

    it.each(routes)(
      'answers 401 session_invalid without a valid session on %s (AC-5)',
      async (_name, _code, call) => {
        const user = await seeded();

        for (const token of [undefined, 'garbage']) {
          const response = await call(token, user.projectId);

          expect(response.status).toBe(401);
          expect(response.body).toEqual({ code: 'session_invalid' });
        }
      },
    );

    it.each(routes)(
      'answers 400 validation_failed with fieldErrors on the ID for a non-UUID on %s (AC-5)',
      async (_name, _code, call) => {
        const user = await seeded();

        const response = await call(user.token, 'not-a-uuid');

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.values(response.body.fieldErrors)).toEqual([['is_uuid']]);
      },
    );

    it.each(routes)(
      'answers the 404 code of the route for an unknown ID on %s (AC-5)',
      async (_name, code, call) => {
        const user = await seeded();

        const response = await call(user.token, randomUUID());

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ code });
      },
    );

    it('answers 403 forbidden with no detail for a Project or Goal of another Workspace (AC-5, NFR-002)', async () => {
      const owner = await seeded();
      const [a] = owner.goalIds as [string];
      await confirm(owner.token, CURRENT.weekStart, [a]);
      const other = await seeded();

      for (const [call, id] of [
        [projectImpact, owner.projectId],
        [archiveImpact, a],
        [completionImpact, a],
      ] as const) {
        const response = await call(other.token, id);

        expect(response.status).toBe(403);
        expect(response.body).toEqual({ code: 'forbidden' });
      }
    });

    it('never names a week or a Goal of another Workspace (AC-5)', async () => {
      const owner = await seeded(1);
      const other = await seeded(1);
      await confirm(other.token, CURRENT.weekStart, [other.goalIds[0]!]);

      const response = await projectImpact(owner.token, owner.projectId);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ goalCount: 1, weeks: [] });
    });
  });
});
