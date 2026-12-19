import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import {
  insertPlanVersion,
  planRowsOf,
  seedGoals,
} from '../../../../test/support/weekly-plan-fixtures.js';
import { PrismaWeeklyPlanRepository } from './prisma-weekly-plan-repository.js';

const WEEK = '2026-03-16';
const AT = new Date('2026-03-18T12:00:00.123Z');

describe('PrismaWeeklyPlanRepository (int, US-06-02-api AC-1, AC-4; US-06-07-api AC-1, AC-2, AC-4)', () => {
  let app: GoalsTestApp;
  const repository = new PrismaWeeklyPlanRepository();

  beforeEach(async () => {
    app = await compileGoalsTestModule({ clock: new FakeClock(AT) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function workspaceWithGoals(count = 3) {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds };
  }

  const confirm = (
    workspaceId: string,
    goals: { goalId: string; plannedAttention: number }[],
    weekStart = WEEK,
  ) =>
    app.unitOfWork.run((tx) =>
      repository.createFirst(
        { workspaceId, weekStart, confirmedAt: AT, goals },
        tx,
      ),
    );

  it('stores version 1 with its Goals and the order sent, Goals sent [c, a, b] (AC-1, D-06-11, D41)', async () => {
    const { workspaceId, goalIds } = await workspaceWithGoals();
    const [a, b, c] = goalIds as [string, string, string];
    const goals = [
      { goalId: c, plannedAttention: 40 },
      { goalId: a, plannedAttention: 30 },
      { goalId: b, plannedAttention: 20 },
    ];

    const stored = await confirm(workspaceId, goals);

    expect(stored).toEqual({
      weekStart: WEEK,
      version: 1,
      confirmedAt: AT,
      goals,
    });
    expect(await planRowsOf(workspaceId)).toEqual({
      plans: [{ week_start: WEEK, version: 1 }],
      versions: [
        { week_start: WEEK, number: 1, confirmed_at: AT.toISOString() },
      ],
      versionGoals: [
        { week_start: WEEK, number: 1, goal_id: a, planned_attention: 30 },
        { week_start: WEEK, number: 1, goal_id: b, planned_attention: 20 },
        { week_start: WEEK, number: 1, goal_id: c, planned_attention: 40 },
      ],
      positions: [
        { week_start: WEEK, goal_id: c, position: 1 },
        { week_start: WEEK, goal_id: a, position: 2 },
        { week_start: WEEK, goal_id: b, position: 3 },
      ],
    });
  });

  it('answers null and leaves every row as it was when the week already has a plan (AC-4)', async () => {
    const { workspaceId, goalIds } = await workspaceWithGoals();
    const [a, b, c] = goalIds as [string, string, string];
    await confirm(workspaceId, [{ goalId: a, plannedAttention: 50 }]);
    const before = await planRowsOf(workspaceId);

    const second = await confirm(workspaceId, [
      { goalId: b, plannedAttention: 10 },
      { goalId: c, plannedAttention: 20 },
    ]);

    expect(second).toBeNull();
    expect(before.plans).toHaveLength(1);
    expect(await planRowsOf(workspaceId)).toEqual(before);
  });

  it('does not let the plan of another Workspace stop this one, and leaves it unchanged (AC-4, ADR-011)', async () => {
    const owner = await workspaceWithGoals();
    const other = await workspaceWithGoals();
    await confirm(owner.workspaceId, [
      { goalId: owner.goalIds[0]!, plannedAttention: 60 },
    ]);
    const ownerBefore = await planRowsOf(owner.workspaceId);

    const stored = await confirm(other.workspaceId, [
      { goalId: other.goalIds[0]!, plannedAttention: 70 },
    ]);

    expect(stored).toMatchObject({ weekStart: WEEK, version: 1 });
    expect(await planRowsOf(owner.workspaceId)).toEqual(ownerBefore);
    expect((await planRowsOf(other.workspaceId)).plans).toHaveLength(1);
  });

  it('stores a plan for each of two different weeks of one Workspace (AC-1)', async () => {
    const { workspaceId, goalIds } = await workspaceWithGoals();
    const goals = [{ goalId: goalIds[0]!, plannedAttention: 50 }];

    await confirm(workspaceId, goals, WEEK);
    await confirm(workspaceId, goals, '2026-03-23');

    expect((await planRowsOf(workspaceId)).plans).toEqual([
      { week_start: WEEK, version: 1 },
      { week_start: '2026-03-23', version: 1 },
    ]);
  });

  it('leaves no row in the four tables when the run fails after createFirst (AC-1, pattern 01)', async () => {
    const { workspaceId, goalIds } = await workspaceWithGoals();
    const failure = new Error('after the plan');

    const caught = await app.unitOfWork
      .run(async (tx) => {
        await repository.createFirst(
          {
            workspaceId,
            weekStart: WEEK,
            confirmedAt: AT,
            goals: [{ goalId: goalIds[0]!, plannedAttention: 50 }],
          },
          tx,
        );
        throw failure;
      })
      .then(
        () => null,
        (reason: unknown) => reason,
      );

    expect(caught).toBe(failure);
    expect(await planRowsOf(workspaceId)).toEqual({
      plans: [],
      versions: [],
      versionGoals: [],
      positions: [],
    });
  });

  describe('findCurrent (US-06-03-api AC-1, AC-2, AC-5)', () => {
    const find = (workspaceId: string, weekStart = WEEK) =>
      app.unitOfWork.run((tx) =>
        repository.findCurrent({ workspaceId, weekStart }, tx),
      );

    it('answers the Goals in plan order [c, a, b] with week text, version and confirmedAt (AC-2, D-06-11)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b, c] = goalIds as [string, string, string];
      const goals = [
        { goalId: c, plannedAttention: 40 },
        { goalId: a, plannedAttention: 30 },
        { goalId: b, plannedAttention: 20 },
      ];
      await confirm(workspaceId, goals);

      await expect(find(workspaceId)).resolves.toEqual({
        weekStart: WEEK,
        version: 1,
        confirmedAt: AT,
        goals,
      });
    });

    it('answers null for a week without a plan and writes nothing (AC-1)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      await confirm(workspaceId, [
        { goalId: goalIds[0]!, plannedAttention: 50 },
      ]);
      const before = await planRowsOf(workspaceId);

      await expect(find(workspaceId, '2026-03-09')).resolves.toBeNull();
      await expect(find(workspaceId, '2099-01-05')).resolves.toBeNull();

      expect(await planRowsOf(workspaceId)).toEqual(before);
    });

    it('does not return the plan of another Workspace for the same Monday (AC-5, ADR-011)', async () => {
      const owner = await workspaceWithGoals();
      const other = await workspaceWithGoals();
      await confirm(owner.workspaceId, [
        { goalId: owner.goalIds[0]!, plannedAttention: 60 },
      ]);

      await expect(find(other.workspaceId)).resolves.toBeNull();
      await expect(find(owner.workspaceId)).resolves.toMatchObject({
        goals: [{ goalId: owner.goalIds[0], plannedAttention: 60 }],
      });
    });

    it('answers only the Goals of the Current version, with their stored allocations, when version 2 drops one (AC-2)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b, c] = goalIds as [string, string, string];
      await confirm(workspaceId, [
        { goalId: c, plannedAttention: 40 },
        { goalId: a, plannedAttention: 30 },
        { goalId: b, plannedAttention: 20 },
      ]);
      const second = new Date('2026-03-19T08:00:00.500Z');
      await insertPlanVersion({
        workspaceId,
        weekStart: WEEK,
        number: 2,
        confirmedAt: second,
        goals: [
          { goalId: a, plannedAttention: 60 },
          { goalId: c, plannedAttention: 25 },
        ],
      });

      await expect(find(workspaceId)).resolves.toEqual({
        weekStart: WEEK,
        version: 2,
        confirmedAt: second,
        goals: [
          { goalId: c, plannedAttention: 25 },
          { goalId: a, plannedAttention: 60 },
        ],
      });
    });
  });

  describe('saving a changed plan (US-06-07-api AC-1, AC-2, AC-4)', () => {
    const SECOND = new Date('2026-03-19T08:00:00.500Z');

    const planIdOf = async (workspaceId: string, weekStart = WEEK) =>
      (
        await db().query<{ id: string }>(
          `SELECT id FROM app.weekly_plans WHERE workspace_id = $1 AND week_start = $2::date`,
          [workspaceId, weekStart],
        )
      ).rows[0]!.id;
    const lock = (workspaceId: string, weekStart = WEEK) =>
      app.unitOfWork.run((tx) =>
        repository.lockForSave({ workspaceId, weekStart }, tx),
      );
    const positionsOf = async (workspaceId: string) =>
      (await planRowsOf(workspaceId)).positions.map((p) => p.goal_id);
    const positionStamps = async (workspaceId: string) =>
      (
        await db().query<{ goal_id: string; stamp: string }>(
          `SELECT goal_id::text AS goal_id, xmin::text AS stamp
             FROM app.weekly_plan_goal_positions WHERE workspace_id = $1 ORDER BY position`,
          [workspaceId],
        )
      ).rows;

    describe('lockForSave', () => {
      it('answers the plan id, the version, the Current Goals and the order of every position row, a dropped Goal included (AC-1, AC-2)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals();
        const [a, b, c] = goalIds as [string, string, string];
        await confirm(workspaceId, [
          { goalId: c, plannedAttention: 40 },
          { goalId: a, plannedAttention: 30 },
          { goalId: b, plannedAttention: 20 },
        ]);
        await insertPlanVersion({
          workspaceId,
          weekStart: WEEK,
          number: 2,
          confirmedAt: SECOND,
          goals: [
            { goalId: a, plannedAttention: 60 },
            { goalId: c, plannedAttention: 25 },
          ],
        });

        const locked = await lock(workspaceId);

        expect(locked).toEqual({
          planId: await planIdOf(workspaceId),
          version: 2,
          current: {
            weekStart: WEEK,
            version: 2,
            confirmedAt: SECOND,
            goals: [
              { goalId: c, plannedAttention: 25 },
              { goalId: a, plannedAttention: 60 },
            ],
          },
          order: [c, a, b],
        });
      });

      it('answers null for a week without a plan and for the plan of another Workspace on the same Monday (AC-4, ADR-011)', async () => {
        const owner = await workspaceWithGoals();
        const other = await workspaceWithGoals();
        await confirm(owner.workspaceId, [
          { goalId: owner.goalIds[0]!, plannedAttention: 60 },
        ]);

        await expect(lock(other.workspaceId)).resolves.toBeNull();
        await expect(lock(owner.workspaceId, '2026-03-23')).resolves.toBeNull();
        await expect(lock(owner.workspaceId)).resolves.not.toBeNull();
      });

      it('writes nothing: every row and every plan row stamp stay as they were (AC-3)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals();
        await confirm(workspaceId, [
          { goalId: goalIds[0]!, plannedAttention: 60 },
        ]);
        const before = await planRowsOf(workspaceId);
        const stamps = await positionStamps(workspaceId);

        await lock(workspaceId);

        expect(await planRowsOf(workspaceId)).toEqual(before);
        expect(await positionStamps(workspaceId)).toEqual(stamps);
      });
    });

    describe('addVersion', () => {
      it('stores version N + 1 with its Goals, raises the plan version and leaves the older rows and the order (AC-1)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals();
        const [a, b, c] = goalIds as [string, string, string];
        await confirm(workspaceId, [
          { goalId: c, plannedAttention: 40 },
          { goalId: a, plannedAttention: 30 },
          { goalId: b, plannedAttention: 20 },
        ]);
        const before = await planRowsOf(workspaceId);

        const stored = await app.unitOfWork.run(async (tx) =>
          repository.addVersion(
            {
              workspaceId,
              planId: await planIdOf(workspaceId),
              expectedVersion: 1,
              confirmedAt: SECOND,
              goals: [
                { goalId: a, plannedAttention: 60 },
                { goalId: c, plannedAttention: 25 },
              ],
            },
            tx,
          ),
        );

        expect(stored).toBe(true);
        expect(await planRowsOf(workspaceId)).toEqual({
          plans: [{ week_start: WEEK, version: 2 }],
          versions: [
            ...before.versions,
            { week_start: WEEK, number: 2, confirmed_at: SECOND.toISOString() },
          ],
          versionGoals: [
            ...before.versionGoals,
            { week_start: WEEK, number: 2, goal_id: a, planned_attention: 60 },
            { week_start: WEEK, number: 2, goal_id: c, planned_attention: 25 },
          ],
          positions: before.positions,
        });
      });

      it('answers false and writes no row for a version other than the stored one (AC-4, ADR-012)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals();
        await confirm(workspaceId, [
          { goalId: goalIds[0]!, plannedAttention: 40 },
        ]);
        const before = await planRowsOf(workspaceId);
        const planId = await planIdOf(workspaceId);

        const results = await app.unitOfWork.run(async (tx) => [
          await repository.addVersion(
            {
              workspaceId,
              planId,
              expectedVersion: 2,
              confirmedAt: SECOND,
              goals: [{ goalId: goalIds[1]!, plannedAttention: 10 }],
            },
            tx,
          ),
          await repository.addVersion(
            {
              workspaceId,
              planId,
              expectedVersion: 0,
              confirmedAt: SECOND,
              goals: [{ goalId: goalIds[1]!, plannedAttention: 10 }],
            },
            tx,
          ),
        ]);

        expect(results).toEqual([false, false]);
        expect(await planRowsOf(workspaceId)).toEqual(before);
      });

      it('does not touch the plan of another Workspace given its id (AC-4, ADR-011)', async () => {
        const owner = await workspaceWithGoals();
        const other = await workspaceWithGoals();
        await confirm(owner.workspaceId, [
          { goalId: owner.goalIds[0]!, plannedAttention: 40 },
        ]);
        const ownerBefore = await planRowsOf(owner.workspaceId);

        const stored = await app.unitOfWork.run(async (tx) =>
          repository.addVersion(
            {
              workspaceId: other.workspaceId,
              planId: await planIdOf(owner.workspaceId),
              expectedVersion: 1,
              confirmedAt: SECOND,
              goals: [{ goalId: other.goalIds[0]!, plannedAttention: 10 }],
            },
            tx,
          ),
        );

        expect(stored).toBe(false);
        expect(await planRowsOf(owner.workspaceId)).toEqual(ownerBefore);
      });
    });

    describe('reorder', () => {
      it('writes position i + 1 for order[i] (AC-2)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals();
        const [a, b, c] = goalIds as [string, string, string];
        await confirm(workspaceId, [
          { goalId: c, plannedAttention: 40 },
          { goalId: a, plannedAttention: 30 },
          { goalId: b, plannedAttention: 20 },
        ]);
        const before = await planRowsOf(workspaceId);

        await app.unitOfWork.run(async (tx) =>
          repository.reorder(
            {
              workspaceId,
              planId: await planIdOf(workspaceId),
              order: [b, c, a],
            },
            tx,
          ),
        );

        const after = await planRowsOf(workspaceId);
        expect(after.positions).toEqual([
          { week_start: WEEK, goal_id: b, position: 1 },
          { week_start: WEEK, goal_id: c, position: 2 },
          { week_start: WEEK, goal_id: a, position: 3 },
        ]);
        expect({ ...after, positions: [] }).toEqual({
          ...before,
          positions: [],
        });
      });

      it('inserts the row of a Goal that has none and moves the others after it (AC-1, C3)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals(4);
        const [a, b, c, d] = goalIds as [string, string, string, string];
        await confirm(workspaceId, [
          { goalId: c, plannedAttention: 40 },
          { goalId: a, plannedAttention: 30 },
          { goalId: b, plannedAttention: 20 },
        ]);

        await app.unitOfWork.run(async (tx) =>
          repository.reorder(
            {
              workspaceId,
              planId: await planIdOf(workspaceId),
              order: [d, c, a, b],
            },
            tx,
          ),
        );

        expect((await planRowsOf(workspaceId)).positions).toEqual([
          { week_start: WEEK, goal_id: d, position: 1 },
          { week_start: WEEK, goal_id: c, position: 2 },
          { week_start: WEEK, goal_id: a, position: 3 },
          { week_start: WEEK, goal_id: b, position: 4 },
        ]);
      });

      it('writes only the rows whose position differs: an equal order leaves every row as it was (AC-2, AC-3)', async () => {
        const { workspaceId, goalIds } = await workspaceWithGoals();
        const [a, b, c] = goalIds as [string, string, string];
        await confirm(workspaceId, [
          { goalId: c, plannedAttention: 40 },
          { goalId: a, plannedAttention: 30 },
          { goalId: b, plannedAttention: 20 },
        ]);
        const planId = await planIdOf(workspaceId);
        const stamps = await positionStamps(workspaceId);

        await app.unitOfWork.run((tx) =>
          repository.reorder({ workspaceId, planId, order: [c, a, b] }, tx),
        );
        expect(await positionStamps(workspaceId)).toEqual(stamps);

        await app.unitOfWork.run((tx) =>
          repository.reorder({ workspaceId, planId, order: [c, b, a] }, tx),
        );
        const moved = await positionStamps(workspaceId);
        expect(moved.map((row) => row.goal_id)).toEqual([c, b, a]);
        expect(moved[0]!.stamp).toBe(stamps[0]!.stamp);
        expect(moved[1]!.stamp).not.toBe(stamps[1]!.stamp);
        expect(await positionsOf(workspaceId)).toEqual([c, b, a]);
      });
    });
  });
  describe('findVersions (US-06-10-api AC-1, AC-2, AC-3)', () => {
    const SECOND = new Date('2026-03-19T08:00:00.500Z');
    const versions = (workspaceId: string, weekStart = WEEK) =>
      app.unitOfWork.run((tx) =>
        repository.findVersions({ workspaceId, weekStart }, tx),
      );
    const planIdOf = async (workspaceId: string) =>
      (
        await db().query<{ id: string }>(
          `SELECT id FROM app.weekly_plans WHERE workspace_id = $1 AND week_start = $2::date`,
          [workspaceId, WEEK],
        )
      ).rows[0]!.id;
    const reorder = async (workspaceId: string, order: string[]) =>
      app.unitOfWork.run(async (tx) =>
        repository.reorder(
          { workspaceId, planId: await planIdOf(workspaceId), order },
          tx,
        ),
      );
    const addVersion = async (
      workspaceId: string,
      expectedVersion: number,
      goals: { goalId: string; plannedAttention: number }[],
    ) =>
      app.unitOfWork.run(async (tx) =>
        repository.addVersion(
          {
            workspaceId,
            planId: await planIdOf(workspaceId),
            expectedVersion,
            confirmedAt: SECOND,
            goals,
          },
          tx,
        ),
      );

    it('answers version 1 alone with its Goals in plan order [c, a, b], then the same version after an order-only save with the new order (AC-1, AC-2, D-06-16)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b, c] = goalIds as [string, string, string];
      await confirm(workspaceId, [
        { goalId: c, plannedAttention: 40 },
        { goalId: a, plannedAttention: 30 },
        { goalId: b, plannedAttention: 20 },
      ]);

      await expect(versions(workspaceId)).resolves.toEqual({
        weekStart: WEEK,
        version: 1,
        versions: [
          {
            number: 1,
            confirmedAt: AT,
            goals: [
              { goalId: c, plannedAttention: 40 },
              { goalId: a, plannedAttention: 30 },
              { goalId: b, plannedAttention: 20 },
            ],
          },
        ],
      });

      await reorder(workspaceId, [b, c, a]);

      await expect(versions(workspaceId)).resolves.toEqual({
        weekStart: WEEK,
        version: 1,
        versions: [
          {
            number: 1,
            confirmedAt: AT,
            goals: [
              { goalId: b, plannedAttention: 20 },
              { goalId: c, plannedAttention: 40 },
              { goalId: a, plannedAttention: 30 },
            ],
          },
        ],
      });
    });

    it('answers the versions newest first, each with its stored Goals in the current plan order, a dropped Goal after the members (AC-1, AC-2, D-06-11)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b, c] = goalIds as [string, string, string];
      await confirm(workspaceId, [
        { goalId: c, plannedAttention: 40 },
        { goalId: a, plannedAttention: 30 },
        { goalId: b, plannedAttention: 20 },
      ]);
      await reorder(workspaceId, [b, c, a]);
      await addVersion(workspaceId, 1, [
        { goalId: c, plannedAttention: 25 },
        { goalId: a, plannedAttention: 60 },
      ]);
      await reorder(workspaceId, [c, a, b]);

      await expect(versions(workspaceId)).resolves.toEqual({
        weekStart: WEEK,
        version: 2,
        versions: [
          {
            number: 2,
            confirmedAt: SECOND,
            goals: [
              { goalId: c, plannedAttention: 25 },
              { goalId: a, plannedAttention: 60 },
            ],
          },
          {
            number: 1,
            confirmedAt: AT,
            goals: [
              { goalId: c, plannedAttention: 40 },
              { goalId: a, plannedAttention: 30 },
              { goalId: b, plannedAttention: 20 },
            ],
          },
        ],
      });
    });

    it('keeps version equal to the Current number while an order-only save leaves the highest number as it was (AC-1)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b] = goalIds as [string, string, string];
      await confirm(workspaceId, [
        { goalId: a, plannedAttention: 40 },
        { goalId: b, plannedAttention: 30 },
      ]);
      await addVersion(workspaceId, 1, [
        { goalId: a, plannedAttention: 50 },
        { goalId: b, plannedAttention: 30 },
      ]);
      await reorder(workspaceId, [b, a]);

      const history = (await versions(workspaceId))!;

      expect(history.version).toBe(2);
      expect(history.versions.map((v) => v.number)).toEqual([2, 1]);
      expect(history.versions[0]!.goals.map((g) => g.goalId)).toEqual([b, a]);
    });

    it('answers null for a week without a plan and for the plan of another Workspace on the same Monday, writing nothing (AC-3, ADR-011)', async () => {
      const owner = await workspaceWithGoals();
      const other = await workspaceWithGoals();
      await confirm(owner.workspaceId, [
        { goalId: owner.goalIds[0]!, plannedAttention: 60 },
      ]);
      const before = await planRowsOf(owner.workspaceId);

      await expect(versions(other.workspaceId)).resolves.toBeNull();
      await expect(
        versions(owner.workspaceId, '2026-03-23'),
      ).resolves.toBeNull();
      await expect(versions(owner.workspaceId)).resolves.not.toBeNull();

      expect(await planRowsOf(owner.workspaceId)).toEqual(before);
      expect((await planRowsOf(other.workspaceId)).plans).toEqual([]);
    });
  });

  describe('findCurrentContaining (US-06-21-api AC-1, AC-2, AC-3, AC-5)', () => {
    const FROM = '2026-03-16';
    const TO = '2026-04-13';
    const SECOND = new Date('2026-03-19T08:00:00.500Z');
    const find = (
      workspaceId: string,
      goalIds: string[],
      bounds: { fromWeekStart: string; toWeekStart: string } = {
        fromWeekStart: FROM,
        toWeekStart: TO,
      },
    ) =>
      app.unitOfWork.run((tx) =>
        repository.findCurrentContaining(
          { workspaceId, goalIds, ...bounds },
          tx,
        ),
      );
    const plan = (goalId: string) => [{ goalId, plannedAttention: 50 }];

    it('answers the weeks of the Current version only: a Goal removed in version 2 is absent, one added is present (AC-1)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b, c] = goalIds as [string, string, string];
      await confirm(workspaceId, [
        { goalId: a, plannedAttention: 50 },
        { goalId: b, plannedAttention: 50 },
      ]);
      await insertPlanVersion({
        workspaceId,
        weekStart: WEEK,
        number: 2,
        confirmedAt: SECOND,
        goals: [
          { goalId: b, plannedAttention: 50 },
          { goalId: c, plannedAttention: 50 },
        ],
      });

      await expect(find(workspaceId, [a])).resolves.toEqual([]);
      await expect(find(workspaceId, [b])).resolves.toEqual([
        { weekStart: WEEK, goalIds: [b] },
      ]);
      await expect(find(workspaceId, [c])).resolves.toEqual([
        { weekStart: WEEK, goalIds: [c] },
      ]);
    });

    it('answers only the asked Goals of each week, grouped by week as text (AC-1, AC-2)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals();
      const [a, b, c] = goalIds as [string, string, string];
      await confirm(workspaceId, [
        { goalId: a, plannedAttention: 40 },
        { goalId: b, plannedAttention: 30 },
        { goalId: c, plannedAttention: 30 },
      ]);

      const read = await find(workspaceId, [a, c]);

      expect(read).toHaveLength(1);
      expect(read[0]!.weekStart).toBe(WEEK);
      expect([...read[0]!.goalIds].sort()).toEqual([a, c]);
      await expect(find(workspaceId, [b])).resolves.toEqual([
        { weekStart: WEEK, goalIds: [b] },
      ]);
    });

    it('takes both bounds inclusive, leaves the weeks outside them out and answers ascending (AC-1, AC-3)', async () => {
      const { workspaceId, goalIds } = await workspaceWithGoals(1);
      const a = goalIds[0]!;
      for (const weekStart of [
        '2026-04-13',
        '2026-03-09',
        '2026-04-20',
        '2026-03-16',
        '2026-03-30',
      ]) {
        await confirm(workspaceId, plan(a), weekStart);
      }

      const read = await find(workspaceId, [a]);

      expect(read.map((week) => week.weekStart)).toEqual([
        '2026-03-16',
        '2026-03-30',
        '2026-04-13',
      ]);
    });

    it('ignores the plans of another Workspace and Goals it does not own, writing nothing (AC-5, ADR-011)', async () => {
      const owner = await workspaceWithGoals(1);
      const other = await workspaceWithGoals(1);
      await confirm(owner.workspaceId, plan(owner.goalIds[0]!), '2026-03-16');
      await confirm(other.workspaceId, plan(other.goalIds[0]!), '2026-03-23');
      const before = await planRowsOf(owner.workspaceId);

      await expect(
        find(owner.workspaceId, [owner.goalIds[0]!, other.goalIds[0]!]),
      ).resolves.toEqual([
        { weekStart: '2026-03-16', goalIds: [owner.goalIds[0]!] },
      ]);
      await expect(
        find(owner.workspaceId, [other.goalIds[0]!]),
      ).resolves.toEqual([]);

      expect(await planRowsOf(owner.workspaceId)).toEqual(before);
    });
  });
});
