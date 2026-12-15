import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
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

describe('PrismaWeeklyPlanRepository (int, US-06-02-api AC-1, AC-4)', () => {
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
});
