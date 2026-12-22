import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  insertGoal,
  insertGoalTransition,
} from '../../../../test/support/goal-fixtures.js';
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
    weekStart = WEEK,
  ) =>
    app.unitOfWork.run((tx) =>
      plans.createFirst(
        { workspaceId, weekStart, confirmedAt: NOW, goals },
        tx,
      ),
    );

  const complete = (goalId: string) =>
    db().query(
      `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
      [goalId],
    );
  const completedOn = (workspaceId: string, goalId: string, at: string) =>
    insertGoalTransition({
      goalId,
      workspaceId,
      kind: 'completed',
      occurredAt: new Date(at),
    });
  const archive = (goalId: string) =>
    db().query(`UPDATE app.goals SET archived_at = now() WHERE id = $1`, [
      goalId,
    ]);
  const archiveProject = (projectId: string) =>
    db().query(`UPDATE app.projects SET archived_at = now() WHERE id = $1`, [
      projectId,
    ]);

  /** One Goal at 100 in the current week, the plan read answers the cause flag and reasons. */
  async function singleGoalPlan() {
    const user = await createUserWithWorkspace();
    const { projectId, goalIds } = await seedGoals(user.workspaceId, 1);
    const goalId = goalIds[0]!;
    await confirm(user.workspaceId, [{ goalId, plannedAttention: 100 }]);
    const read = async () => {
      const { plan } = await useCase.execute({ userId: user.id, week: WEEK });
      return {
        cause: plan!.goals[0]!.causesNeedsReview,
        reasons: plan!.needsReviewReasons,
        needsReview: plan!.needsReview,
      };
    };
    return { user, projectId, goalId, read };
  }
  const MARKED = {
    cause: true,
    reasons: ['inactive_goals'],
    needsReview: true,
  };
  const CLEAR = { cause: false, reasons: [], needsReview: false };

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
        causesNeedsReview: true,
      }),
      expect.objectContaining({
        goalId: archived,
        plannedAttention: 35,
        completed: false,
        archived: true,
        project: { id: projectId, name: 'Health', archived: false },
        causesNeedsReview: true,
      }),
      {
        goalId: underOld,
        plannedAttention: 25,
        name: 'Legacy',
        completed: false,
        archived: false,
        project: { id: oldProject, name: 'Old', archived: true },
        causesNeedsReview: true,
      },
    ]);
    expect(read.plan).toMatchObject({
      totalPlannedAttention: 100,
      unallocated: 0,
      needsReview: true,
      needsReviewReasons: ['inactive_goals'],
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

  describe('Needs Review for an inactive Goal (US-06-20-api AC-1, AC-2, AC-3, AC-4)', () => {
    it('leaves an Active Goal of an active Project unmarked at 100 (AC-1)', async () => {
      const { read } = await singleGoalPlan();

      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('marks an archived Goal and a Goal of an archived Project, and keeps the total reason beside them (AC-1)', async () => {
      const user = await createUserWithWorkspace();
      const { goalIds } = await seedGoals(user.workspaceId, 2);
      const [archived, active] = goalIds as [string, string];
      await confirm(user.workspaceId, [
        { goalId: archived, plannedAttention: 50 },
        { goalId: active, plannedAttention: 30 },
      ]);
      await archive(archived);

      const { plan } = await useCase.execute({ userId: user.id, week: WEEK });

      expect(plan!.goals.map((g) => g.causesNeedsReview)).toEqual([
        true,
        false,
      ]);
      expect(plan).toMatchObject({
        unallocated: 20,
        needsReview: true,
        needsReviewReasons: ['unallocated', 'inactive_goals'],
      });
    });

    it('exempts a Goal completed inside the week, also after the Goal or its Project is archived (AC-2)', async () => {
      const { user, projectId, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await completedOn(user.workspaceId, goalId, '2026-03-17T10:00:00.000Z');

      await expect(read()).resolves.toEqual(CLEAR);
      await archive(goalId);
      await expect(read()).resolves.toEqual(CLEAR);
      await archiveProject(projectId);
      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('marks a Goal completed before the week began (AC-2)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await completedOn(user.workspaceId, goalId, '2026-03-15T23:59:59.000Z');

      await expect(read()).resolves.toEqual(MARKED);
    });

    it('judges a Goal completed twice by its latest completion (AC-2)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await completedOn(user.workspaceId, goalId, '2026-03-10T10:00:00.000Z');
      await completedOn(user.workspaceId, goalId, '2026-03-17T10:00:00.000Z');

      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('marks a Goal reopened and then archived (AC-2)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await completedOn(user.workspaceId, goalId, '2026-03-17T10:00:00.000Z');
      await insertGoalTransition({
        goalId,
        workspaceId: user.workspaceId,
        kind: 'reopened',
        occurredAt: new Date('2026-03-17T11:00:00.000Z'),
      });
      await archive(goalId);

      await expect(read()).resolves.toEqual(MARKED);
    });

    it('answers the total only for a past week and does not read the Goals as causes (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const { goalIds } = await seedGoals(user.workspaceId, 1);
      await confirm(
        user.workspaceId,
        [{ goalId: goalIds[0]!, plannedAttention: 100 }],
        '2026-03-09',
      );
      await archive(goalIds[0]!);

      const { plan } = await useCase.execute({
        userId: user.id,
        week: '2026-03-09',
      });

      expect(plan).toMatchObject({
        needsReview: false,
        needsReviewReasons: [],
      });
      expect(plan!.goals[0]).toMatchObject({
        archived: true,
        causesNeedsReview: false,
      });
    });

    it('marks the plan of a future week (AC-1)', async () => {
      const user = await createUserWithWorkspace();
      const { goalIds } = await seedGoals(user.workspaceId, 1);
      await confirm(
        user.workspaceId,
        [{ goalId: goalIds[0]!, plannedAttention: 100 }],
        '2026-03-23',
      );
      await archive(goalIds[0]!);

      const { plan } = await useCase.execute({
        userId: user.id,
        week: '2026-03-23',
      });

      expect(plan).toMatchObject({
        needsReview: true,
        needsReviewReasons: ['inactive_goals'],
      });
    });

    it('no longer marks the plan once a new version drops the Goal (AC-4)', async () => {
      const user = await createUserWithWorkspace();
      const { goalIds } = await seedGoals(user.workspaceId, 2);
      const [gone, kept] = goalIds as [string, string];
      await confirm(user.workspaceId, [
        { goalId: gone, plannedAttention: 60 },
        { goalId: kept, plannedAttention: 40 },
      ]);
      await archive(gone);
      await insertPlanVersion({
        workspaceId: user.workspaceId,
        weekStart: WEEK,
        number: 2,
        confirmedAt: new Date('2026-03-18T13:00:00.000Z'),
        goals: [{ goalId: kept, plannedAttention: 100 }],
      });

      const { plan } = await useCase.execute({ userId: user.id, week: WEEK });

      expect(plan).toMatchObject({
        version: 2,
        needsReview: false,
        needsReviewReasons: [],
      });
    });

    it('no longer marks the plan once an archived Active Goal is restored (AC-4)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await archive(goalId);
      await expect(read()).resolves.toEqual(MARKED);

      await app.restoreGoal.execute({ userId: user.id, goalId });

      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('no longer marks the plan once its archived Project is restored (AC-4)', async () => {
      const { user, projectId, read } = await singleGoalPlan();
      await archiveProject(projectId);
      await expect(read()).resolves.toEqual(MARKED);

      await app.restoreProject.execute({ userId: user.id, projectId });

      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('no longer marks the plan once a Goal completed before the week is reopened (AC-4)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await completedOn(user.workspaceId, goalId, '2026-03-10T10:00:00.000Z');
      await expect(read()).resolves.toEqual(MARKED);

      await app.reopenGoal.execute({ userId: user.id, goalId });

      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('keeps the mark when an archived Goal completed before the week is restored, it stays Completed (AC-4, C1)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await completedOn(user.workspaceId, goalId, '2026-03-10T10:00:00.000Z');
      await archive(goalId);

      await app.restoreGoal.execute({ userId: user.id, goalId });

      await expect(read()).resolves.toEqual(MARKED);
    });

    it('keeps the mark when the Project of a Goal still Completed with no completion is restored (AC-4, C1)', async () => {
      const { user, projectId, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await archiveProject(projectId);

      await app.restoreProject.execute({ userId: user.id, projectId });

      await expect(read()).resolves.toEqual(MARKED);
    });

    it('keeps a restored Goal completed in the week exempt (AC-4, AC-2)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await complete(goalId);
      await completedOn(user.workspaceId, goalId, '2026-03-17T10:00:00.000Z');
      await archive(goalId);

      await app.restoreGoal.execute({ userId: user.id, goalId });

      await expect(read()).resolves.toEqual(CLEAR);
    });

    it('writes nothing: plan, version, position and week rows stay as they were (AC-4)', async () => {
      const { user, goalId, read } = await singleGoalPlan();
      await archive(goalId);
      const plansBefore = await planRowsOf(user.workspaceId);
      const weeksBefore = await weekRowsOf(user.workspaceId);

      await read();

      expect(await planRowsOf(user.workspaceId)).toEqual(plansBefore);
      expect(await weekRowsOf(user.workspaceId)).toEqual(weeksBefore);
    });

    it('reads the completions of the caller Workspace only (AC-5, ADR-011)', async () => {
      const owner = await singleGoalPlan();
      const other = await createUserWithWorkspace();
      await complete(owner.goalId);
      await completedOn(
        owner.user.workspaceId,
        owner.goalId,
        '2026-03-17T10:00:00.000Z',
      );

      await expect(
        useCase.execute({ userId: other.id, week: WEEK }),
      ).resolves.toMatchObject({ plan: null });
      await expect(owner.read()).resolves.toEqual(CLEAR);
    });
  });
});
