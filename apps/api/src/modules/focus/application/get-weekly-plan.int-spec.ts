import { FakeClock } from '../../../../test/support/fake-clock.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { weekRowsOf } from '../../../../test/support/week-fixtures.js';
import {
  planRowsOf,
  seedGoals,
} from '../../../../test/support/weekly-plan-fixtures.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { GetWeeklyPlan } from './get-weekly-plan.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const WEEK = '2026-03-16';

describe('GetWeeklyPlan (int, US-06-03-api AC-1, AC-3)', () => {
  let app: GoalsTestApp;
  let useCase: GetWeeklyPlan;
  const plans = new PrismaWeeklyPlanRepository();

  beforeEach(async () => {
    const clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
    useCase = new GetWeeklyPlan(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      plans,
      new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
    );
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const confirm = (
    workspaceId: string,
    goals: { goalId: string; plannedAttention: number }[],
  ) =>
    app.unitOfWork.run((tx) =>
      plans.createFirst(
        { workspaceId, weekStart: WEEK, confirmedAt: NOW, goals },
        tx,
      ),
    );

  it('answers the live flags of a Completed, an archived and an archived-Project Goal, with the stored allocations, and leaves every plan row as it was (AC-3, BR-022)', async () => {
    const user = await createUserWithWorkspace();
    const { projectId, goalIds } = await seedGoals(user.workspaceId, 2);
    const [completed, archived] = goalIds as [string, string];
    const oldProject = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
      archived: true,
    });
    const underOld = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: oldProject,
      name: 'Legacy',
      nameKey: 'legacy',
      priority: 2,
    });
    await confirm(user.workspaceId, [
      { goalId: completed, plannedAttention: 40 },
      { goalId: archived, plannedAttention: 35 },
      { goalId: underOld, plannedAttention: 25 },
    ]);
    await db().query(
      `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
      [completed],
    );
    await db().query(`UPDATE app.goals SET archived_at = now() WHERE id = $1`, [
      archived,
    ]);
    const before = await planRowsOf(user.workspaceId);

    const read = await useCase.execute({ userId: user.id, week: WEEK });

    expect(read.plan?.goals).toEqual([
      expect.objectContaining({
        goalId: completed,
        plannedAttention: 40,
        completed: true,
        archived: false,
        project: { id: projectId, name: 'Health', archived: false },
      }),
      expect.objectContaining({
        goalId: archived,
        plannedAttention: 35,
        completed: false,
        archived: true,
        project: { id: projectId, name: 'Health', archived: false },
      }),
      {
        goalId: underOld,
        plannedAttention: 25,
        name: 'Legacy',
        completed: false,
        archived: false,
        project: { id: oldProject, name: 'Old', archived: true },
      },
    ]);
    expect(read.plan).toMatchObject({
      totalPlannedAttention: 100,
      unallocated: 0,
      needsReview: false,
    });
    expect(await planRowsOf(user.workspaceId)).toEqual(before);
  });

  it('answers the live Goal name, not a copy (AC-3, epic §8)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 1);
    await confirm(user.workspaceId, [
      { goalId: goalIds[0]!, plannedAttention: 50 },
    ]);
    await db().query(`UPDATE app.goals SET name = 'Renamed' WHERE id = $1`, [
      goalIds[0],
    ]);

    const read = await useCase.execute({ userId: user.id, week: WEEK });

    expect(read.plan?.goals[0]).toMatchObject({ name: 'Renamed' });
  });

  it.each([
    ['a past Monday', '2026-03-02'],
    ['the current Monday', '2026-03-16'],
    ['a far-future Monday', '2099-01-05'],
  ])(
    'answers plan null for %s and creates no plan, week or position row (AC-1, BR-020, D-06-13)',
    async (_name, week) => {
      const user = await createUserWithWorkspace();
      await seedGoals(user.workspaceId, 1);
      const weeksBefore = await weekRowsOf(user.workspaceId);

      const read = await useCase.execute({ userId: user.id, week });

      expect(read).toEqual({ weekStart: week, timeZone: 'UTC', plan: null });
      expect(await planRowsOf(user.workspaceId)).toEqual({
        plans: [],
        versions: [],
        versionGoals: [],
        positions: [],
      });
      expect(await weekRowsOf(user.workspaceId)).toEqual(weeksBefore);
    },
  );

  it('answers plan null for a week another Workspace has planned (AC-5, ADR-011)', async () => {
    const owner = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(owner.workspaceId, 1);
    await confirm(owner.workspaceId, [
      { goalId: goalIds[0]!, plannedAttention: 50 },
    ]);

    await expect(
      useCase.execute({ userId: other.id, week: WEEK }),
    ).resolves.toMatchObject({ plan: null });
  });
});
