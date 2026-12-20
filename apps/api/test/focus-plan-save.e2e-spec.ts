import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import { postGoalAction } from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { finalizeWeek, weekRowsOf } from './support/week-fixtures.js';
import { planRowsOf, seedGoals } from './support/weekly-plan-fixtures.js';

const PLANS = '/api/v1/focus/plans';
const REVISION = '/api/v1/workspace/revision';
const START = new Date('2026-03-18T12:00:00.000Z');
const LATER = new Date('2026-03-18T12:05:00.456Z');
const W = '2026-03-16';
const LAST_PLANNABLE = '2026-04-13';
const PAST = '2026-03-09';
const BEYOND = '2026-04-20';

type Entry = { goalId: string; plannedAttention: unknown };

describe('PUT /api/v1/focus/plans/{week} (e2e, US-06-07-api)', () => {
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

  const bearer = (call: request.Test, token: string | undefined) =>
    token ? call.set('Authorization', `Bearer ${token}`) : call;
  const put = (
    token: string | undefined,
    week: string,
    version: unknown,
    goals: Entry[],
  ) =>
    bearer(request(app.getHttpServer()).put(`${PLANS}/${week}`), token).send({
      version,
      goals,
    });
  const putBody = (token: string | undefined, week: string, body: unknown) =>
    bearer(request(app.getHttpServer()).put(`${PLANS}/${week}`), token).send(
      body as object,
    );
  const confirm = (token: string, week: string, goals: Entry[]) =>
    bearer(request(app.getHttpServer()).post(`${PLANS}/${week}`), token).send({
      version: 0,
      goals,
    });
  const entry = (goalId: string, plannedAttention: number): Entry => ({
    goalId,
    plannedAttention,
  });
  const revisionOf = async (user: WeekCaller) =>
    (await getWith(app, REVISION, user.token)).body.revision as string;

  /** A signed-in user whose Workspace has `count` Goals, IDs sorted ascending. */
  async function seeded(
    count = 4,
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  /** Confirmed [c 40, a 30, b 20] on `week`: the plan the saves below change. */
  async function confirmed(week = W) {
    const user = await seeded();
    const [a, b, c, d] = user.goalIds as [string, string, string, string];
    const response = await confirm(user.token, week, [
      entry(c, 40),
      entry(a, 30),
      entry(b, 20),
    ]);
    expect(response.status).toBe(201);
    return { ...user, a, b, c, d };
  }

  describe('a changed plan (AC-1)', () => {
    it('answers 200 with version 2 at the Clock time, the Goals in request order, and stores the snapshot (AC-1)', async () => {
      const user = await confirmed();
      const { a, b, c, d } = user;
      const v1 = await planRowsOf(user.workspaceId);
      clock.set(LATER);

      const response = await put(user.token, W, 1, [
        entry(a, 35),
        entry(c, 40),
        entry(d, 10),
      ]);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        weekStart: W,
        timeZone: 'UTC',
        plan: {
          version: 2,
          originalVersion: 1,
          confirmedAt: LATER.toISOString(),
          goals: [a, c, d].map((goalId, i) => ({
            goalId,
            plannedAttention: [35, 40, 10][i],
            name: expect.stringMatching(/^Goal \d$/) as unknown,
            completed: false,
            archived: false,
            project: { id: user.projectId, name: 'Health', archived: false },
            causesNeedsReview: false,
          })),
          totalPlannedAttention: 85,
          unallocated: 15,
          needsReview: true,
          needsReviewReasons: ['unallocated'],
        },
      });
      expect(await planRowsOf(user.workspaceId)).toEqual({
        plans: [{ week_start: W, version: 2 }],
        versions: [
          ...v1.versions,
          { week_start: W, number: 2, confirmed_at: LATER.toISOString() },
        ],
        versionGoals: [
          ...v1.versionGoals,
          { week_start: W, number: 2, goal_id: a, planned_attention: 35 },
          { week_start: W, number: 2, goal_id: c, planned_attention: 40 },
          { week_start: W, number: 2, goal_id: d, planned_attention: 10 },
        ],
        positions: [
          { week_start: W, goal_id: a, position: 1 },
          { week_start: W, goal_id: c, position: 2 },
          { week_start: W, goal_id: d, position: 3 },
          { week_start: W, goal_id: b, position: 4 },
        ],
      });
    });

    it('saves a new version of 100 Goals at Planned Attention 1 in request order (US-06-26-api AC-2)', async () => {
      const user = await seeded(100);
      const all = [...user.goalIds].reverse();
      expect((await confirm(user.token, W, [entry(all[0]!, 100)])).status).toBe(
        201,
      );

      const response = await put(
        user.token,
        W,
        1,
        all.map((goalId) => entry(goalId, 1)),
      );

      expect(response.status).toBe(200);
      expect(response.body.plan.version).toBe(2);
      expect(
        response.body.plan.goals.map((goal: { goalId: string }) => goal.goalId),
      ).toEqual(all);
      const rows = await planRowsOf(user.workspaceId);
      expect(rows.versionGoals.filter((row) => row.number === 2)).toHaveLength(
        100,
      );
    });

    it('saves the plan of the last plannable week: confirm on 2026-04-13, then PUT at version 1 stores v2 (AC-1, AC-6)', async () => {
      const user = await confirmed(LAST_PLANNABLE);
      const v1 = await planRowsOf(user.workspaceId);

      const response = await put(user.token, LAST_PLANNABLE, 1, [
        entry(user.c, 45),
        entry(user.a, 30),
        entry(user.b, 20),
      ]);

      expect(response.status).toBe(200);
      expect(response.body.weekStart).toBe(LAST_PLANNABLE);
      expect(response.body.plan.version).toBe(2);
      const rows = await planRowsOf(user.workspaceId);
      expect(rows.plans).toEqual([{ week_start: LAST_PLANNABLE, version: 2 }]);
      expect(rows.versions).toHaveLength(2);
      expect(rows.versions[0]).toEqual(v1.versions[0]);
    });

    it('lets the read answer the saved plan as Current (AC-1)', async () => {
      const user = await confirmed();
      await put(user.token, W, 1, [entry(user.a, 35)]);

      const read = await getWith(app, `${PLANS}/${W}`, user.token);

      expect(read.status).toBe(200);
      expect(read.body.plan).toMatchObject({
        version: 2,
        goals: [{ goalId: user.a, plannedAttention: 35 }],
      });
    });
  });

  describe('a new order, and no change (AC-2, AC-3)', () => {
    it('answers 200 with the new order at the same version and confirmedAt, and its repeat 200 (AC-2)', async () => {
      const user = await confirmed();
      const { a, b, c } = user;
      const v1 = await planRowsOf(user.workspaceId);
      clock.set(LATER);
      const reordered = [entry(b, 20), entry(c, 40), entry(a, 30)];

      const first = await put(user.token, W, 1, reordered);
      const repeat = await put(user.token, W, 1, reordered);

      expect(first.status).toBe(200);
      expect(first.body.plan).toMatchObject({
        version: 1,
        confirmedAt: START.toISOString(),
        goals: [{ goalId: b }, { goalId: c }, { goalId: a }],
      });
      expect(repeat.status).toBe(200);
      expect(repeat.body).toEqual(first.body);
      expect(await planRowsOf(user.workspaceId)).toEqual({
        ...v1,
        positions: [
          { week_start: W, goal_id: b, position: 1 },
          { week_start: W, goal_id: c, position: 2 },
          { week_start: W, goal_id: a, position: 3 },
        ],
      });
    });

    it('answers 200 with the plan as it is and writes nothing for an unchanged save; the Workspace revision stays (AC-3)', async () => {
      const user = await confirmed();
      const before = await planRowsOf(user.workspaceId);
      const revision = await revisionOf(user);
      clock.set(LATER);

      const response = await put(user.token, W, 1, [
        entry(user.c, 40),
        entry(user.a, 30),
        entry(user.b, 20),
      ]);

      expect(response.status).toBe(200);
      expect(response.body.plan).toMatchObject({
        version: 1,
        confirmedAt: START.toISOString(),
        goals: [{ goalId: user.c }, { goalId: user.a }, { goalId: user.b }],
      });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
      expect(await revisionOf(user)).toBe(revision);
    });
  });

  describe('a version other than the Current one (AC-4, AC-7)', () => {
    it('answers 409 stale_write, with no fieldErrors, to the repeat of a substantive save and changes no row (AC-4, ADR-016 §1)', async () => {
      const user = await confirmed();
      const body = [entry(user.a, 35), entry(user.c, 40)];
      expect((await put(user.token, W, 1, body)).status).toBe(200);
      const before = await planRowsOf(user.workspaceId);

      const repeat = await put(user.token, W, 1, body);

      expect(repeat.status).toBe(409);
      expect(repeat.body).toEqual({ code: 'stale_write' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers 409 stale_write for version 2 on a plan at version 1 (AC-4)', async () => {
      const user = await confirmed();
      const before = await planRowsOf(user.workspaceId);

      const response = await put(user.token, W, 2, [entry(user.a, 35)]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers 409 stale_write for a week with no plan and leaves no week row (AC-4)', async () => {
      const user = await seeded();

      const response = await put(user.token, W, 1, [
        entry(user.goalIds[0]!, 35),
      ]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await planRowsOf(user.workspaceId)).toEqual({
        plans: [],
        versions: [],
        versionGoals: [],
        positions: [],
      });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('answers 409 stale_write for a week that only another Workspace has a plan for (AC-4, ADR-011)', async () => {
      const owner = await confirmed();
      const other = await seeded(1);
      const before = await planRowsOf(owner.workspaceId);

      const response = await put(other.token, W, 1, [
        entry(other.goalIds[0]!, 35),
      ]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await planRowsOf(owner.workspaceId)).toEqual(before);
    });

    it('lets exactly one of two simultaneous saves at one version win (AC-4, NFR-003)', async () => {
      const user = await confirmed();

      const responses = await Promise.all([
        put(user.token, W, 1, [entry(user.a, 35)]),
        put(user.token, W, 1, [entry(user.b, 35)]),
      ]);

      expect(responses.map((r) => r.status).sort((x, y) => x - y)).toEqual([
        200, 409,
      ]);
      const rows = await planRowsOf(user.workspaceId);
      expect(rows.plans).toEqual([{ week_start: W, version: 2 }]);
      expect(rows.versions).toHaveLength(2);
    });

    it('answers 409 stale_write, not the Goal code, for a stale version and a newly added archived Goal (AC-7, D-06-17)', async () => {
      const user = await confirmed();
      const archived = await seedGoals(user.workspaceId, 1, {
        goalArchived: true,
      });
      expect((await put(user.token, W, 1, [entry(user.a, 35)])).status).toBe(
        200,
      );

      const response = await put(user.token, W, 1, [
        entry(user.a, 35),
        entry(archived.goalIds[0]!, 10),
      ]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
    });

    it('answers 409 stale_write to a POST confirm of a week that has a plan, after a save (AC-4)', async () => {
      const user = await confirmed();
      await put(user.token, W, 1, [entry(user.a, 35)]);

      const response = await confirm(user.token, W, [entry(user.b, 10)]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
    });
  });

  describe('Goals that became ineligible (AC-5, BR-022)', () => {
    /** Three Goals, each in its own Project, confirmed Active on W. */
    async function threeConfirmed() {
      const user = await weekCaller(app);
      const completeProject = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Alpha',
        nameKey: 'alpha',
        priority: 1,
      });
      const toComplete = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: completeProject,
        name: 'Finish',
        nameKey: 'finish',
        priority: 2,
        progress: 100,
      });
      const toArchive = (await seedGoals(user.workspaceId, 1)).goalIds[0]!;
      const inProject = await seedGoals(user.workspaceId, 1);
      const inArchivedProject = inProject.goalIds[0]!;
      expect(
        (
          await confirm(user.token, W, [
            entry(toComplete, 30),
            entry(toArchive, 30),
            entry(inArchivedProject, 30),
          ])
        ).status,
      ).toBe(201);
      return {
        ...user,
        toComplete,
        toArchive,
        inArchivedProject,
        archivedProjectId: inProject.projectId,
      };
    }

    it('keeps a Completed, an archived and an archived-Project Goal in v2 and shows their live state (AC-5)', async () => {
      const user = await threeConfirmed();
      const { toComplete, toArchive, inArchivedProject } = user;
      expect(
        (await postGoalAction(app, user.token, toComplete, 'complete')).status,
      ).toBe(200);
      expect(
        (await postGoalAction(app, user.token, toArchive, 'archive')).status,
      ).toBe(200);
      expect(
        (
          await bearer(
            request(app.getHttpServer()).post(
              `/api/v1/projects/${user.archivedProjectId}/archive`,
            ),
            user.token,
          ).send()
        ).status,
      ).toBe(200);

      const response = await put(user.token, W, 1, [
        entry(toComplete, 20),
        entry(toArchive, 25),
        entry(inArchivedProject, 35),
      ]);

      expect(response.status).toBe(200);
      expect(response.body.plan.version).toBe(2);
      const goals = response.body.plan.goals as {
        goalId: string;
        plannedAttention: number;
        completed: boolean;
        archived: boolean;
        project: { archived: boolean };
        causesNeedsReview: boolean;
      }[];
      expect(goals[0]).toMatchObject({
        goalId: toComplete,
        plannedAttention: 20,
        completed: true,
        causesNeedsReview: false,
      });
      expect(goals[1]).toMatchObject({
        goalId: toArchive,
        plannedAttention: 25,
        archived: true,
        causesNeedsReview: true,
      });
      expect(goals[2]).toMatchObject({
        goalId: inArchivedProject,
        plannedAttention: 35,
        project: { archived: true },
        causesNeedsReview: true,
      });
      expect(response.body.plan).toMatchObject({
        totalPlannedAttention: 80,
        needsReview: true,
        needsReviewReasons: ['unallocated', 'inactive_goals'],
      });
    });

    it('answers 409 with fieldErrors for the newly added ineligible Goals only, never for a retained one (AC-5)', async () => {
      const user = await threeConfirmed();
      expect(
        (await postGoalAction(app, user.token, user.toComplete, 'complete'))
          .status,
      ).toBe(200);
      const newlyArchived = (
        await seedGoals(user.workspaceId, 1, { goalArchived: true })
      ).goalIds[0]!;
      const newlyCompleted = (
        await seedGoals(user.workspaceId, 1, { goalStatus: 'completed' })
      ).goalIds[0]!;
      const before = await planRowsOf(user.workspaceId);

      const response = await put(user.token, W, 1, [
        entry(user.toComplete, 20),
        entry(newlyArchived, 10),
        entry(user.toArchive, 30),
        entry(newlyCompleted, 10),
      ]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        code: 'goal_archived',
        fieldErrors: {
          'goals.1.goalId': ['goal_archived'],
          'goals.3.goalId': ['goal_completed'],
        },
      });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });

  describe('the week (AC-6, AC-7)', () => {
    it.each([
      ['a Monday before the current one', PAST, 'week_in_past'],
      [
        'the Monday 5 weeks after the current one',
        BEYOND,
        'week_beyond_planning_range',
      ],
    ])(
      'answers 422 for %s, whatever the plan: the range decides before the plan is read (AC-6, AC-7)',
      async (_name, week, code) => {
        const user = await seeded(1);

        const response = await put(user.token, week, 1, [
          entry(user.goalIds[0]!, 10),
        ]);

        expect(response.status).toBe(422);
        expect(response.body).toEqual({ code });
        expect(await planRowsOf(user.workspaceId)).toEqual({
          plans: [],
          versions: [],
          versionGoals: [],
          positions: [],
        });
        expect(await weekRowsOf(user.workspaceId)).toEqual([]);
      },
    );

    it('answers 409 week_finalized for a week finalized after its plan was confirmed, changing nothing (AC-6)', async () => {
      const user = await confirmed();
      await finalizeWeek(user.workspaceId, W);
      const before = await planRowsOf(user.workspaceId);

      const response = await put(user.token, W, 1, [entry(user.a, 35)]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers 409 week_finalized, not stale_write, for a stale version on a week finalized after confirm (AC-7)', async () => {
      const user = await confirmed();
      await finalizeWeek(user.workspaceId, W);

      const response = await put(user.token, W, 9, [entry(user.a, 35)]);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
    });

    it('answers 403 for a foreign Goal on a past week: the Goal decides before the range (AC-7, ADR-011)', async () => {
      const user = await seeded(1);
      const stranger = await seeded(1);

      const response = await put(user.token, PAST, 1, [
        entry(stranger.goalIds[0]!, 10),
      ]);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
    });

    it('answers 404 goal_not_found for an unknown Goal and stores nothing (AC-7)', async () => {
      const user = await confirmed();
      const before = await planRowsOf(user.workspaceId);

      const response = await put(user.token, W, 1, [
        entry(user.a, 35),
        entry(randomUUID(), 10),
      ]);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers 403 forbidden for a Goal of another Workspace and stores nothing (AC-7, ADR-011)', async () => {
      const user = await confirmed();
      const stranger = await seeded(1);
      const before = await planRowsOf(user.workspaceId);

      const response = await put(user.token, W, 1, [
        entry(user.a, 35),
        entry(stranger.goalIds[0]!, 10),
      ]);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });

  describe('validation and session (AC-6)', () => {
    it.each<
      [string, (user: { a: string; b: string }) => unknown, string, string]
    >([
      [
        'a total of 101',
        (u) => ({ version: 1, goals: [entry(u.a, 60), entry(u.b, 41)] }),
        'goals',
        'max_total',
      ],
      [
        'version 0',
        (u) => ({ version: 0, goals: [entry(u.a, 10)] }),
        'version',
        'min',
      ],
      [
        'version 2147483648',
        (u) => ({ version: 2147483648, goals: [entry(u.a, 10)] }),
        'version',
        'max',
      ],
      [
        'a missing version',
        (u) => ({ goals: [entry(u.a, 10)] }),
        'version',
        'is_int',
      ],
      ['no Goal', () => ({ version: 1, goals: [] }), 'goals', 'array_min_size'],
      [
        'an array item (US-06-17-api AC-2)',
        (u) => ({ version: 1, goals: [[entry(u.a, 10)]] }),
        'goals.0',
        'nested_validation',
      ],
      [
        'an attention of 0',
        (u) => ({ version: 1, goals: [entry(u.a, 0)] }),
        'goals.0.plannedAttention',
        'min',
      ],
    ])(
      'answers 400 for %s and changes nothing (AC-6)',
      async (_name, build, key, code) => {
        const user = await confirmed();
        const before = await planRowsOf(user.workspaceId);

        const response = await putBody(user.token, W, build(user));

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual([key]);
        expect(response.body.fieldErrors[key]).toContain(code);
        expect(await planRowsOf(user.workspaceId)).toEqual(before);
      },
    );

    it('answers 400 whitelist_validation for an unknown key, never trusting a workspaceId (AC-6, ADR-011)', async () => {
      const user = await confirmed();

      const response = await putBody(user.token, W, {
        version: 1,
        goals: [entry(user.a, 10)],
        workspaceId: user.workspaceId,
      });

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors).toEqual({
        workspaceId: ['whitelist_validation'],
      });
    });

    it('answers 400 with exactly week for a date that is not a Monday (AC-6)', async () => {
      const user = await confirmed();

      const response = await put(user.token, '2026-03-17', 1, [
        entry(user.a, 10),
      ]);

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors).toEqual({ week: ['monday'] });
    });

    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-6)', async (_name, token) => {
      const user = await confirmed();
      const before = await planRowsOf(user.workspaceId);

      const response = await put(token, W, 1, [entry(user.a, 10)]);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });
});
