import { FakeClock } from '../../../../test/support/fake-clock.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  finalizeWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import {
  planRowsOf,
  seedGoals,
  type PlanRows,
} from '../../../../test/support/weekly-plan-fixtures.js';
import { WeekFinalizedError, WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import { WorkspaceAccessDeniedError } from '../../workspaces/contracts/index.js';
import {
  PlanGoalsNotEligibleError,
  StalePlanWriteError,
  WeekBeyondPlanningRangeError,
  WeekInPastError,
} from '../domain/errors.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import { PlanningRange } from './planning-range.js';
import { SavePlanChanges } from './save-plan-changes.js';
import type { PlanGoal } from './weekly-plan-repository.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const LATER = new Date('2026-03-19T09:30:00.456Z');
const LATEST = new Date('2026-03-20T10:45:00.789Z');
const WEEK = '2026-03-16';
const LAST_PLANNABLE = '2026-04-13';

const goal = (goalId: string, plannedAttention: number): PlanGoal => ({
  goalId,
  plannedAttention,
});

describe('SavePlanChanges (int, US-06-07-api AC-1..AC-7)', () => {
  let app: GoalsTestApp;
  let clock: FakeClock;

  beforeEach(async () => {
    clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const partsOf = (
    plans = new PrismaWeeklyPlanRepository(),
  ): ConstructorParameters<typeof SavePlanChanges> => [
    app.unitOfWork,
    new CallerWorkspace(app.workspaces),
    app.goalReferences,
    new WeekLock(new PrismaWeekRepository()),
    plans,
    clock,
    new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
    app.weekCalendar,
    new PlanningRange(app.weekCalendar),
  ];
  const saver = (plans?: PrismaWeeklyPlanRepository) =>
    new SavePlanChanges(...partsOf(plans));
  const confirmer = () => new ConfirmFirstPlan(...partsOf());

  async function seed(count = 4) {
    const user = await createUserWithWorkspace();
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const confirm = (user: Seeded, goals: PlanGoal[], week = WEEK) =>
    confirmer().execute({ userId: user.id, week, goals });
  const save = (
    user: { id: string },
    version: number,
    goals: PlanGoal[],
    week = WEEK,
    useCase = saver(),
  ) => useCase.execute({ userId: user.id, week, version, goals });
  /** The error of a refused save, or 'resolved'. */
  const refusal = (run: () => Promise<unknown>): Promise<unknown> =>
    run().then(
      () => 'resolved',
      (reason: unknown) => reason,
    );

  const versionRows = (rows: PlanRows, number: number) => ({
    version: rows.versions.filter((row) => row.number === number),
    goals: rows.versionGoals.filter((row) => row.number === number),
  });
  const revisionOf = async (workspaceId: string) =>
    (
      await db().query<{ revision: string }>(
        `SELECT revision::text AS revision FROM app.workspaces WHERE id = $1`,
        [workspaceId],
      )
    ).rows[0]!.revision;

  describe('a changed plan becomes the next version (AC-1)', () => {
    it('stores v2 and v3 as snapshots at the Clock time, answers them, and leaves every older version as it was (AC-1)', async () => {
      const user = await seed();
      const [a, b, c, d] = user.goalIds as [string, string, string, string];
      await confirm(user, [goal(c, 40), goal(a, 30), goal(b, 20)]);
      const afterV1 = await planRowsOf(user.workspaceId);

      clock.set(LATER);
      const second = await save(user, 1, [
        goal(a, 35),
        goal(c, 40),
        goal(d, 10),
      ]);

      expect(second.plan).toMatchObject({
        version: 2,
        confirmedAt: LATER,
        totalPlannedAttention: 85,
        unallocated: 15,
        goals: [
          { goalId: a, plannedAttention: 35 },
          { goalId: c, plannedAttention: 40 },
          { goalId: d, plannedAttention: 10 },
        ],
      });
      const afterV2 = await planRowsOf(user.workspaceId);
      expect(afterV2.plans).toEqual([{ week_start: WEEK, version: 2 }]);
      expect(versionRows(afterV2, 1)).toEqual(versionRows(afterV1, 1));
      expect(versionRows(afterV2, 2)).toEqual({
        version: [
          { week_start: WEEK, number: 2, confirmed_at: LATER.toISOString() },
        ],
        goals: [
          { week_start: WEEK, number: 2, goal_id: a, planned_attention: 35 },
          { week_start: WEEK, number: 2, goal_id: c, planned_attention: 40 },
          { week_start: WEEK, number: 2, goal_id: d, planned_attention: 10 },
        ],
      });
      expect(afterV2.positions.map((p) => p.goal_id)).toEqual([a, c, d, b]);

      clock.set(LATEST);
      const third = await save(user, 2, [goal(d, 50), goal(a, 35)]);

      expect(third.plan).toMatchObject({
        version: 3,
        confirmedAt: LATEST,
        goals: [
          { goalId: d, plannedAttention: 50 },
          { goalId: a, plannedAttention: 35 },
        ],
      });
      const afterV3 = await planRowsOf(user.workspaceId);
      expect(afterV3.plans).toEqual([{ week_start: WEEK, version: 3 }]);
      expect(versionRows(afterV3, 1)).toEqual(versionRows(afterV1, 1));
      expect(versionRows(afterV3, 2)).toEqual(versionRows(afterV2, 2));
      expect(versionRows(afterV3, 3).goals).toEqual([
        { week_start: WEEK, number: 3, goal_id: a, planned_attention: 35 },
        { week_start: WEEK, number: 3, goal_id: d, planned_attention: 50 },
      ]);
    });

    it('saves the plan of the last plannable week to v2 and leaves v1 as it was (AC-1, AC-6)', async () => {
      const user = await seed();
      const [a, b] = user.goalIds as [string, string];
      await confirm(user, [goal(a, 40)], LAST_PLANNABLE);
      const afterV1 = await planRowsOf(user.workspaceId);

      clock.set(LATER);
      const saved = await save(
        user,
        1,
        [goal(a, 40), goal(b, 20)],
        LAST_PLANNABLE,
      );

      expect(saved.weekStart).toBe(LAST_PLANNABLE);
      expect(saved.plan).toMatchObject({ version: 2, confirmedAt: LATER });
      const rows = await planRowsOf(user.workspaceId);
      expect(rows.plans).toEqual([{ week_start: LAST_PLANNABLE, version: 2 }]);
      expect(versionRows(rows, 1)).toEqual(versionRows(afterV1, 1));
      expect(versionRows(rows, 2).goals).toHaveLength(2);
    });

    it('does not let a save of one week change the plan of another week (AC-1)', async () => {
      const user = await seed();
      const [a, b] = user.goalIds as [string, string];
      await confirm(user, [goal(a, 40)]);
      await confirm(user, [goal(b, 40)], '2026-03-23');
      const otherBefore = (await planRowsOf(user.workspaceId)).versions.filter(
        (row) => row.week_start === '2026-03-23',
      );

      await save(user, 1, [goal(a, 50)]);

      const rows = await planRowsOf(user.workspaceId);
      expect(rows.plans).toEqual([
        { week_start: WEEK, version: 2 },
        { week_start: '2026-03-23', version: 1 },
      ]);
      expect(
        rows.versions.filter((row) => row.week_start === '2026-03-23'),
      ).toEqual(otherBefore);
    });

    it('leaves rows equal to the snapshot when the order write fails after the version was stored (AC-1, pattern 01)', async () => {
      const user = await seed();
      const [a, b, c] = user.goalIds as [string, string, string];
      await confirm(user, [goal(c, 40), goal(a, 30)]);
      const before = await planRowsOf(user.workspaceId);
      const failure = new Error('after the version');
      const plans = Object.assign(new PrismaWeeklyPlanRepository(), {
        reorder: () => Promise.reject(failure),
      });

      const error = await refusal(() =>
        save(
          user,
          1,
          [goal(c, 40), goal(a, 30), goal(b, 10)],
          WEEK,
          saver(plans),
        ),
      );

      expect(error).toBe(failure);
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });

  describe('a new order alone, and a save that changes nothing (AC-2, AC-3)', () => {
    it('keeps the version, the confirmedAt and every version row, and moves the positions (AC-2)', async () => {
      const user = await seed();
      const [a, b, c] = user.goalIds as [string, string, string];
      await confirm(user, [goal(c, 40), goal(a, 30), goal(b, 20)]);
      const before = await planRowsOf(user.workspaceId);

      clock.set(LATER);
      const saved = await save(user, 1, [
        goal(b, 20),
        goal(c, 40),
        goal(a, 30),
      ]);

      expect(saved.plan).toMatchObject({
        version: 1,
        confirmedAt: NOW,
        goals: [{ goalId: b }, { goalId: c }, { goalId: a }],
      });
      const after = await planRowsOf(user.workspaceId);
      expect(after).toEqual({
        ...before,
        positions: [
          { week_start: WEEK, goal_id: b, position: 1 },
          { week_start: WEEK, goal_id: c, position: 2 },
          { week_start: WEEK, goal_id: a, position: 3 },
        ],
      });
    });

    it('answers the same body for the repeat of an applied order, writing nothing (AC-2, A1)', async () => {
      const user = await seed();
      const [a, b, c] = user.goalIds as [string, string, string];
      await confirm(user, [goal(c, 40), goal(a, 30), goal(b, 20)]);
      const reordered = [goal(b, 20), goal(c, 40), goal(a, 30)];
      const first = await save(user, 1, reordered);
      const after = await planRowsOf(user.workspaceId);

      const repeat = await save(user, 1, reordered);

      expect(repeat).toEqual(first);
      expect(await planRowsOf(user.workspaceId)).toEqual(after);
    });

    it('lets a later save at the same version overwrite the order, losing no version, Goal or allocation (AC-2, D-06-16)', async () => {
      const user = await seed();
      const [a, b, c] = user.goalIds as [string, string, string];
      const original = [goal(c, 40), goal(a, 30), goal(b, 20)];
      await confirm(user, original);
      const v1 = versionRows(await planRowsOf(user.workspaceId), 1);

      await save(user, 1, [goal(a, 30), goal(b, 20), goal(c, 40)]);
      await save(user, 1, [goal(c, 40), goal(b, 20), goal(a, 30)]);

      const afterReorders = await planRowsOf(user.workspaceId);
      expect(afterReorders.plans).toEqual([{ week_start: WEEK, version: 1 }]);
      expect(afterReorders.positions.map((p) => p.goal_id)).toEqual([c, b, a]);
      expect(versionRows(afterReorders, 1)).toEqual(v1);

      // A substantive save at version 1 that still carries the order from before the reorders.
      const saved = await save(user, 1, [
        goal(c, 40),
        goal(a, 35),
        goal(b, 20),
      ]);

      expect(saved.plan).toMatchObject({ version: 2 });
      const rows = await planRowsOf(user.workspaceId);
      expect(rows.positions.map((p) => p.goal_id)).toEqual([c, a, b]);
      expect(versionRows(rows, 1)).toEqual(v1);
      expect(versionRows(rows, 2).goals).toHaveLength(3);
    });

    it('stores nothing and does not raise the Workspace revision for a request equal to the Current version (AC-3)', async () => {
      const user = await seed();
      const [a, b, c] = user.goalIds as [string, string, string];
      const same = [goal(c, 40), goal(a, 30), goal(b, 20)];
      const confirmed = await confirm(user, same);
      const rows = await planRowsOf(user.workspaceId);
      const revision = await revisionOf(user.workspaceId);
      const weeks = await weekRowsOf(user.workspaceId);

      clock.set(LATER);
      const saved = await save(user, 1, same);

      expect(saved).toEqual(confirmed);
      expect(await planRowsOf(user.workspaceId)).toEqual(rows);
      expect(await revisionOf(user.workspaceId)).toBe(revision);
      expect(await weekRowsOf(user.workspaceId)).toEqual(weeks);
    });

    it('raises the Workspace revision for an order-only save and for a new version (AC-2, AC-1)', async () => {
      const user = await seed();
      const [a, b] = user.goalIds as [string, string];
      await confirm(user, [goal(a, 40), goal(b, 30)]);
      const revision = await revisionOf(user.workspaceId);

      await save(user, 1, [goal(b, 30), goal(a, 40)]);
      const afterOrder = await revisionOf(user.workspaceId);
      await save(user, 1, [goal(b, 30), goal(a, 45)]);

      expect(afterOrder).not.toBe(revision);
      expect(await revisionOf(user.workspaceId)).not.toBe(afterOrder);
    });
  });

  describe('a version other than the Current one (AC-4, AC-7)', () => {
    it('refuses a version below the Current one with StalePlanWriteError and changes no row (AC-4)', async () => {
      const user = await seed();
      const [a, b] = user.goalIds as [string, string];
      await confirm(user, [goal(a, 40)]);
      await save(user, 1, [goal(a, 50)]);
      const before = await planRowsOf(user.workspaceId);

      expect(
        await refusal(() => save(user, 1, [goal(a, 60), goal(b, 10)])),
      ).toBeInstanceOf(StalePlanWriteError);

      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('refuses a version above the Current one: 2 on a plan at v1 (AC-4)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];
      await confirm(user, [goal(a, 40)]);
      const before = await planRowsOf(user.workspaceId);

      expect(await refusal(() => save(user, 2, [goal(a, 50)]))).toBeInstanceOf(
        StalePlanWriteError,
      );

      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('refuses the repeat of an applied substantive save (AC-4, ADR-016 §1)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];
      await confirm(user, [goal(a, 40)]);
      await save(user, 1, [goal(a, 50)]);
      const before = await planRowsOf(user.workspaceId);

      expect(await refusal(() => save(user, 1, [goal(a, 50)]))).toBeInstanceOf(
        StalePlanWriteError,
      );

      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('refuses a week without a plan and leaves no week row behind (AC-4)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];

      expect(await refusal(() => save(user, 1, [goal(a, 50)]))).toBeInstanceOf(
        StalePlanWriteError,
      );

      expect(await planRowsOf(user.workspaceId)).toEqual({
        plans: [],
        versions: [],
        versionGoals: [],
        positions: [],
      });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('sees the plan of another Workspace on the same Monday as no plan and leaves it unchanged (AC-4, ADR-011)', async () => {
      const owner = await seed();
      const caller = await seed();
      await confirm(owner, [goal(owner.goalIds[0]!, 40)]);
      const ownerBefore = await planRowsOf(owner.workspaceId);

      expect(
        await refusal(() => save(caller, 1, [goal(caller.goalIds[0]!, 50)])),
      ).toBeInstanceOf(StalePlanWriteError);

      expect(await planRowsOf(owner.workspaceId)).toEqual(ownerBefore);
      expect((await planRowsOf(caller.workspaceId)).plans).toEqual([]);
    });

    it('answers StalePlanWriteError, not the Goal refusal, for an older version and a newly added archived Goal (AC-4, AC-7, D-06-17)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];
      const archived = await seedGoals(user.workspaceId, 1, {
        goalArchived: true,
      });
      await confirm(user, [goal(a, 40)]);
      await save(user, 1, [goal(a, 50)]);
      const before = await planRowsOf(user.workspaceId);

      const error = await refusal(() =>
        save(user, 1, [goal(a, 50), goal(archived.goalIds[0]!, 10)]),
      );

      expect(error).toBeInstanceOf(StalePlanWriteError);
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });

  describe('Goals that became ineligible (AC-5, BR-022, D-03-05)', () => {
    /** Three Goals, each in its own Project, Active when the plan is confirmed. */
    async function threeRetained() {
      const user = await createUserWithWorkspace();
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
      const archivedProject = await seedGoals(user.workspaceId, 1);
      return {
        ...user,
        toComplete,
        toArchive,
        inArchivedProject: archivedProject.goalIds[0]!,
        archivedProjectId: archivedProject.projectId,
      };
    }

    it('keeps a Completed, an archived and an archived-Project Goal in v2 with a changed allocation, showing their live state (AC-5)', async () => {
      const user = await threeRetained();
      const { toComplete, toArchive, inArchivedProject } = user;
      await confirmer().execute({
        userId: user.id,
        week: WEEK,
        goals: [
          goal(toComplete, 30),
          goal(toArchive, 30),
          goal(inArchivedProject, 30),
        ],
      });
      await app.completeGoal.execute({ userId: user.id, goalId: toComplete });
      await app.archiveGoal.execute({ userId: user.id, goalId: toArchive });
      await app.archiveProject.execute({
        userId: user.id,
        projectId: user.archivedProjectId,
      });

      const saved = await save(user, 1, [
        goal(toComplete, 20),
        goal(toArchive, 25),
        goal(inArchivedProject, 35),
      ]);

      expect(saved.plan?.version).toBe(2);
      const rows = saved.plan!.goals;
      expect(rows[0]).toMatchObject({
        goalId: toComplete,
        plannedAttention: 20,
        completed: true,
        archived: false,
        project: { archived: false },
        causesNeedsReview: false,
      });
      expect(rows[1]).toMatchObject({
        goalId: toArchive,
        plannedAttention: 25,
        archived: true,
        completed: false,
        causesNeedsReview: true,
      });
      expect(rows[2]).toMatchObject({
        goalId: inArchivedProject,
        plannedAttention: 35,
        project: { archived: true },
        causesNeedsReview: true,
      });
      expect(saved.plan).toMatchObject({
        totalPlannedAttention: 80,
        needsReview: true,
        needsReviewReasons: ['unallocated', 'inactive_goals'],
      });
      expect(
        versionRows(await planRowsOf(user.workspaceId), 2).goals,
      ).toHaveLength(3);
    });

    it('keeps retained ineligible Goals through an order-only save (AC-5, AC-2)', async () => {
      const user = await threeRetained();
      const { toComplete, toArchive } = user;
      await confirmer().execute({
        userId: user.id,
        week: WEEK,
        goals: [goal(toComplete, 30), goal(toArchive, 30)],
      });
      await app.completeGoal.execute({ userId: user.id, goalId: toComplete });
      await app.archiveGoal.execute({ userId: user.id, goalId: toArchive });

      const saved = await save(user, 1, [
        goal(toArchive, 30),
        goal(toComplete, 30),
      ]);

      expect(saved.plan).toMatchObject({
        version: 1,
        goals: [{ goalId: toArchive }, { goalId: toComplete }],
      });
    });

    it('refuses a newly added and a re-added ineligible Goal with their indexes, and does not list the retained one (AC-5, D-06-17)', async () => {
      const user = await threeRetained();
      const { toComplete, toArchive, inArchivedProject } = user;
      const newlyArchived = (
        await seedGoals(user.workspaceId, 1, { goalArchived: true })
      ).goalIds[0]!;
      // v1 [toComplete, toArchive]; v2 drops toArchive; then toArchive is archived and
      // toComplete is Completed.
      await confirmer().execute({
        userId: user.id,
        week: WEEK,
        goals: [goal(toComplete, 30), goal(toArchive, 30)],
      });
      await save(user, 1, [goal(toComplete, 30), goal(inArchivedProject, 30)]);
      await app.archiveGoal.execute({ userId: user.id, goalId: toArchive });
      await app.completeGoal.execute({ userId: user.id, goalId: toComplete });
      const before = await planRowsOf(user.workspaceId);

      const error = await refusal(() =>
        save(user, 2, [
          goal(toComplete, 20),
          goal(newlyArchived, 10),
          goal(toArchive, 10),
        ]),
      );

      expect(error).toBeInstanceOf(PlanGoalsNotEligibleError);
      expect((error as PlanGoalsNotEligibleError).goals).toEqual([
        { index: 1, reason: 'goal_archived' },
        { index: 2, reason: 'goal_archived' },
      ]);
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('refuses a newly added Completed Goal and a Goal of an archived Project with their reasons (AC-5, BR-022)', async () => {
      const user = await seed(1);
      const completed = (
        await seedGoals(user.workspaceId, 1, { goalStatus: 'completed' })
      ).goalIds[0]!;
      const inArchived = (
        await seedGoals(user.workspaceId, 1, { projectArchived: true })
      ).goalIds[0]!;
      await confirm(user, [goal(user.goalIds[0]!, 40)]);
      const before = await planRowsOf(user.workspaceId);

      const error = await refusal(() =>
        save(user, 1, [
          goal(user.goalIds[0]!, 40),
          goal(completed, 10),
          goal(inArchived, 10),
        ]),
      );

      expect((error as PlanGoalsNotEligibleError).goals).toEqual([
        { index: 1, reason: 'goal_completed' },
        { index: 2, reason: 'project_archived' },
      ]);
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });

  describe('the week (AC-6, AC-7)', () => {
    it('refuses a week finalized after its plan was confirmed with WeekFinalizedError and changes nothing (AC-6)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];
      await confirm(user, [goal(a, 40)]);
      await finalizeWeek(user.workspaceId, WEEK);
      const before = await planRowsOf(user.workspaceId);

      expect(await refusal(() => save(user, 1, [goal(a, 50)]))).toBeInstanceOf(
        WeekFinalizedError,
      );

      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers WeekFinalizedError, not StalePlanWriteError, for an old version on a finalized week (AC-7)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];
      await confirm(user, [goal(a, 40)]);
      await finalizeWeek(user.workspaceId, WEEK);

      expect(await refusal(() => save(user, 7, [goal(a, 50)]))).toBeInstanceOf(
        WeekFinalizedError,
      );
    });

    it.each([
      ['unfinalized', false],
      ['finalized', true],
    ])(
      'refuses a %s week before the current one with WeekInPastError, whatever the version (AC-6, AC-7)',
      async (_name, finalized) => {
        clock.set(new Date('2026-03-11T12:00:00.000Z'));
        const user = await seed();
        const [a] = user.goalIds as [string];
        await confirm(user, [goal(a, 40)], '2026-03-09');
        if (finalized) await finalizeWeek(user.workspaceId, '2026-03-09');
        clock.set(NOW);
        const before = await planRowsOf(user.workspaceId);

        expect(
          await refusal(() => save(user, 1, [goal(a, 50)], '2026-03-09')),
        ).toBeInstanceOf(WeekInPastError);
        expect(
          await refusal(() => save(user, 9, [goal(a, 50)], '2026-03-09')),
        ).toBeInstanceOf(WeekInPastError);

        expect(await planRowsOf(user.workspaceId)).toEqual(before);
      },
    );

    it('answers WeekBeyondPlanningRangeError for the Monday 5 weeks after the current one, with no week row (AC-6)', async () => {
      const user = await seed();
      const [a] = user.goalIds as [string];

      expect(
        await refusal(() => save(user, 1, [goal(a, 50)], '2026-04-20')),
      ).toBeInstanceOf(WeekBeyondPlanningRangeError);

      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('answers WorkspaceAccessDeniedError for a foreign Goal on a past week: the Goal decides first (AC-7, ADR-011)', async () => {
      const user = await seed();
      const stranger = await seed(1);

      expect(
        await refusal(() =>
          save(user, 1, [goal(stranger.goalIds[0]!, 10)], '2026-03-09'),
        ),
      ).toBeInstanceOf(WorkspaceAccessDeniedError);
    });

    it('lets a stale version on a finalized past week answer WeekInPastError (AC-7)', async () => {
      clock.set(new Date('2026-03-11T12:00:00.000Z'));
      const user = await seed();
      const [a] = user.goalIds as [string];
      await confirm(user, [goal(a, 40)], '2026-03-09');
      await finalizeWeek(user.workspaceId, '2026-03-09');
      clock.set(NOW);

      expect(
        await refusal(() => save(user, 5, [goal(a, 50)], '2026-03-09')),
      ).toBeInstanceOf(WeekInPastError);
    });
  });
});
