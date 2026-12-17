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
  insertPlanVersion,
  planRowsOf,
  seedGoals,
} from '../../../../test/support/weekly-plan-fixtures.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { GetCarryForward } from './get-carry-forward.js';
import { PlanningRange } from './planning-range.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const WEEK = '2026-03-16';
const SOURCE = '2026-03-09';

describe('GetCarryForward (int, US-06-09-api AC-1..AC-4, AC-6)', () => {
  let app: GoalsTestApp;
  let useCase: GetCarryForward;
  const plans = new PrismaWeeklyPlanRepository();

  beforeEach(async () => {
    app = await compileGoalsTestModule({ clock: new FakeClock(NOW) });
    useCase = new GetCarryForward(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      app.weekCalendar,
      new PlanningRange(app.weekCalendar),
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
    weekStart: string,
    goals: { goalId: string; plannedAttention: number }[],
  ) =>
    app.unitOfWork.run((tx) =>
      plans.createFirst(
        { workspaceId, weekStart, confirmedAt: NOW, goals },
        tx,
      ),
    );

  it('answers only the Goals of the Current version in plan order with the stored allocations (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 3);
    const [a, b, c] = goalIds as [string, string, string];
    await confirm(user.workspaceId, SOURCE, [
      { goalId: c, plannedAttention: 40 },
      { goalId: a, plannedAttention: 30 },
      { goalId: b, plannedAttention: 20 },
    ]);
    await insertPlanVersion({
      workspaceId: user.workspaceId,
      weekStart: SOURCE,
      number: 2,
      confirmedAt: new Date('2026-03-12T08:00:00.500Z'),
      goals: [
        { goalId: a, plannedAttention: 60 },
        { goalId: c, plannedAttention: 25 },
      ],
    });
    const before = await planRowsOf(user.workspaceId);
    const weeksBefore = await weekRowsOf(user.workspaceId);

    const read = await useCase.execute({ userId: user.id, week: WEEK });

    expect(read.weekStart).toBe(SOURCE);
    expect(read.timeZone).toBe('UTC');
    expect(read.plan).toMatchObject({
      version: 2,
      confirmedAt: new Date('2026-03-12T08:00:00.500Z'),
      totalPlannedAttention: 85,
      unallocated: 15,
      needsReview: true,
      needsReviewReasons: ['unallocated'],
    });
    expect(read.plan?.goals.map((g) => [g.goalId, g.plannedAttention])).toEqual(
      [
        [c, 25],
        [a, 60],
      ],
    );
    expect(await planRowsOf(user.workspaceId)).toEqual(before);
    expect(await weekRowsOf(user.workspaceId)).toEqual(weeksBefore);
  });

  it('answers the live flags of a Completed, an archived and an archived-Project Goal with the stored allocations, refusing nothing and leaving every row as it was (AC-3, BR-022)', async () => {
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
    await confirm(user.workspaceId, SOURCE, [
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
        causesNeedsReview: false,
      },
    ]);
    expect(read.plan).toMatchObject({
      needsReview: false,
      needsReviewReasons: [],
    });
    expect(await planRowsOf(user.workspaceId)).toEqual(before);
  });

  it('answers plan null when the preceding week is empty and the week before it is planned (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 1);
    await confirm(user.workspaceId, '2026-03-02', [
      { goalId: goalIds[0]!, plannedAttention: 50 },
    ]);
    const before = await planRowsOf(user.workspaceId);

    await expect(
      useCase.execute({ userId: user.id, week: WEEK }),
    ).resolves.toEqual({ weekStart: SOURCE, timeZone: 'UTC', plan: null });

    expect(await planRowsOf(user.workspaceId)).toEqual(before);
    expect(await weekRowsOf(user.workspaceId)).toEqual([]);
  });

  it('answers plan null for a plannable week that already has a plan (AC-5)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 1);
    const goals = [{ goalId: goalIds[0]!, plannedAttention: 50 }];
    await confirm(user.workspaceId, SOURCE, goals);
    await confirm(user.workspaceId, WEEK, goals);

    await expect(
      useCase.execute({ userId: user.id, week: WEEK }),
    ).resolves.toMatchObject({ weekStart: SOURCE, plan: null });
  });

  it('answers plan null when only another Workspace has a plan for the preceding Monday (AC-6, ADR-011)', async () => {
    const owner = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(owner.workspaceId, 1);
    await confirm(owner.workspaceId, SOURCE, [
      { goalId: goalIds[0]!, plannedAttention: 50 },
    ]);

    await expect(
      useCase.execute({ userId: other.id, week: WEEK }),
    ).resolves.toEqual({ weekStart: SOURCE, timeZone: 'UTC', plan: null });
  });
});
