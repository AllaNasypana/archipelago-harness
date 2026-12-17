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
} from '../../../../test/support/weekly-plan-fixtures.js';
import { WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import { ListWeeklyPlanVersions } from './list-weekly-plan-versions.js';
import { PlanningRange } from './planning-range.js';
import { SavePlanChanges } from './save-plan-changes.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';
import type { PlanGoal } from './weekly-plan-repository.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const LATER = new Date('2026-03-19T09:30:00.456Z');
const LATEST = new Date('2026-03-20T10:45:00.789Z');
const WEEK = '2026-03-16';

const goal = (goalId: string, plannedAttention: number): PlanGoal => ({
  goalId,
  plannedAttention,
});

describe('ListWeeklyPlanVersions (int, US-06-10-api AC-1..AC-5)', () => {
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

  const plans = new PrismaWeeklyPlanRepository();
  const partsOf = (): ConstructorParameters<typeof SavePlanChanges> => [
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
  const lister = () =>
    new ListWeeklyPlanVersions(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      plans,
      new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
    );

  async function seed(count = 4) {
    const user = await createUserWithWorkspace();
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const confirm = (user: Seeded, goals: PlanGoal[], week = WEEK) =>
    new ConfirmFirstPlan(...partsOf()).execute({
      userId: user.id,
      week,
      goals,
    });
  const save = (
    user: { id: string },
    version: number,
    goals: PlanGoal[],
    week = WEEK,
  ) =>
    new SavePlanChanges(...partsOf()).execute({
      userId: user.id,
      week,
      version,
      goals,
    });
  const list = (user: { id: string }, week = WEEK) =>
    lister().execute({ userId: user.id, week });

  /** Version 1, 2 and 3 of the Goals a, b, c, d (positions after v3: [d, a, c, b]). */
  async function threeVersions() {
    const user = await seed();
    const [a, b, c, d] = user.goalIds as [string, string, string, string];
    await confirm(user, [goal(c, 40), goal(a, 30), goal(b, 20)]);
    clock.set(LATER);
    await save(user, 1, [goal(a, 35), goal(c, 40), goal(d, 10)]);
    clock.set(LATEST);
    await save(user, 2, [goal(d, 50), goal(a, 35)]);
    return { user, a, b, c, d };
  }

  const stored = (read: Awaited<ReturnType<typeof list>>) =>
    read.versions.map((v) => ({
      number: v.number,
      confirmedAt: v.confirmedAt,
      original: v.original,
      allocations: Object.fromEntries(
        v.goals.map((g) => [g.goalId, g.plannedAttention]),
      ),
      totalPlannedAttention: v.totalPlannedAttention,
      unallocated: v.unallocated,
      needsReview: v.needsReview,
      needsReviewReasons: v.needsReviewReasons,
    }));

  it('lists v1, v2 and v3 newest first with flags, stored allocations, derived totals and the zone (AC-1, AC-2)', async () => {
    const { user, a, b, c, d } = await threeVersions();

    const read = await list(user);

    expect(read).toMatchObject({
      weekStart: WEEK,
      timeZone: 'UTC',
      version: 3,
    });
    expect(
      read.versions.map((v) => [
        v.number,
        v.original,
        v.current,
        v.confirmedAt,
      ]),
    ).toEqual([
      [3, false, true, LATEST],
      [2, false, false, LATER],
      [1, true, false, NOW],
    ]);
    expect(
      read.versions.map((v) =>
        v.goals.map((g) => [g.goalId, g.plannedAttention]),
      ),
    ).toEqual([
      [
        [d, 50],
        [a, 35],
      ],
      [
        [d, 10],
        [a, 35],
        [c, 40],
      ],
      [
        [a, 30],
        [c, 40],
        [b, 20],
      ],
    ]);
    expect(
      read.versions.map((v) => [
        v.totalPlannedAttention,
        v.unallocated,
        v.needsReview,
      ]),
    ).toEqual([
      [85, 15, true],
      [85, 15, true],
      [90, 10, true],
    ]);
    expect(read.versions.map((v) => v.needsReviewReasons)).toEqual([
      ['unallocated'],
      ['unallocated'],
      ['unallocated'],
    ]);
  });

  it('keeps v1 and v2 as they were after v3: same number, confirmedAt, original, allocations and totals, v2 no longer Current (AC-2)', async () => {
    const user = await seed();
    const [a, b, c, d] = user.goalIds as [string, string, string, string];
    await confirm(user, [goal(c, 40), goal(a, 30), goal(b, 20)]);
    clock.set(LATER);
    await save(user, 1, [goal(a, 35), goal(c, 40), goal(d, 10)]);
    const afterV2 = await list(user);
    clock.set(LATEST);
    await save(user, 2, [goal(d, 50), goal(a, 35)]);

    const afterV3 = await list(user);

    expect(afterV2.versions[0]).toMatchObject({ number: 2, current: true });
    expect(afterV3.versions[1]).toMatchObject({ number: 2, current: false });
    expect(stored(afterV3).slice(1)).toEqual(stored(afterV2));
    expect(afterV3.versions[2]!.current).toBe(false);
  });

  it('lists the Goals of v1 and v2 in the order of v3, the dropped Goals after the members (AC-2, D-06-11)', async () => {
    const { user, a, b, c, d } = await threeVersions();

    const read = await list(user);

    expect(read.versions.map((v) => v.goals.map((g) => g.goalId))).toEqual([
      [d, a],
      [d, a, c],
      [a, c, b],
    ]);
  });

  it('keeps the version, the numbers and every confirmedAt after an order-only save, and re-orders every item (AC-1, AC-2, D-06-16)', async () => {
    const { user, a, b, c, d } = await threeVersions();
    const before = await list(user);

    clock.set(new Date('2026-03-21T08:00:00.000Z'));
    await save(user, 3, [goal(a, 35), goal(d, 50)]);
    const after = await list(user);

    expect(after.version).toBe(3);
    expect(after.versions.map((v) => [v.number, v.confirmedAt])).toEqual(
      before.versions.map((v) => [v.number, v.confirmedAt]),
    );
    expect(stored(after)).toEqual(stored(before));
    expect(after.versions.map((v) => v.goals.map((g) => g.goalId))).toEqual([
      [a, d],
      [a, d, c],
      [a, c, b],
    ]);
  });

  it('shows a Completed, an archived and an archived-Project Goal in every version holding it, allocations unchanged (AC-2, AC-5, BR-022)', async () => {
    const user = await seed(3);
    const [a, b, c] = user.goalIds as [string, string, string];
    const oldProject = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
    });
    const legacy = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: oldProject,
      name: 'Legacy',
      nameKey: 'legacy',
      priority: 2,
    });
    await confirm(user, [
      goal(c, 40),
      goal(a, 20),
      goal(b, 20),
      goal(legacy, 10),
    ]);
    clock.set(LATER);
    await save(user, 1, [goal(a, 25), goal(c, 40), goal(legacy, 10)]);
    await db().query(
      `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
      [a],
    );
    await db().query(`UPDATE app.goals SET archived_at = now() WHERE id = $1`, [
      b,
    ]);
    await db().query(
      `UPDATE app.projects SET archived_at = now() WHERE id = $1`,
      [oldProject],
    );
    const before = await planRowsOf(user.workspaceId);

    const read = await list(user);

    const rowOf = (number: number, goalId: string) =>
      read.versions
        .find((v) => v.number === number)!
        .goals.find((g) => g.goalId === goalId)!;
    for (const number of [1, 2]) {
      expect(rowOf(number, a)).toMatchObject({
        completed: true,
        archived: false,
      });
      expect(rowOf(number, legacy).project).toMatchObject({
        id: oldProject,
        archived: true,
      });
      expect(rowOf(number, c)).toMatchObject({
        completed: false,
        archived: false,
        plannedAttention: 40,
      });
    }
    expect(rowOf(1, b)).toMatchObject({ archived: true, plannedAttention: 20 });
    expect(rowOf(1, a).plannedAttention).toBe(20);
    // Only the Current version of the current week names its causes (AC-3, AC-5).
    expect(
      [a, b, c, legacy].map((goalId) => rowOf(1, goalId).causesNeedsReview),
    ).toEqual([false, false, false, false]);
    expect(
      [a, c, legacy].map((goalId) => rowOf(2, goalId).causesNeedsReview),
    ).toEqual([true, false, true]);
    expect(read.versions.map((v) => v.needsReviewReasons)).toEqual([
      ['unallocated', 'inactive_goals'],
      ['unallocated'],
    ]);
    expect(rowOf(2, a).plannedAttention).toBe(25);
    expect(await planRowsOf(user.workspaceId)).toEqual(before);
  });

  it('shows the new name of a renamed Goal in v1 (AC-5, A2)', async () => {
    const { user, c } = await threeVersions();
    await db().query(`UPDATE app.goals SET name = 'Renamed' WHERE id = $1`, [
      c,
    ]);

    const read = await list(user);

    expect(read.versions[2]!.goals.find((g) => g.goalId === c)).toMatchObject({
      name: 'Renamed',
      plannedAttention: 40,
    });
  });

  it('writes no plan, week or position row, for a planned and for an unplanned week (AC-3)', async () => {
    const { user } = await threeVersions();
    const planned = await planRowsOf(user.workspaceId);
    const weeks = await weekRowsOf(user.workspaceId);

    await list(user);
    const empty = await list(user, '2026-03-30');

    expect(empty).toEqual({
      weekStart: '2026-03-30',
      timeZone: 'UTC',
      version: 0,
      versions: [],
    });
    expect(await planRowsOf(user.workspaceId)).toEqual(planned);
    expect(await weekRowsOf(user.workspaceId)).toEqual(weeks);

    const lone = await seed(1);
    const loneWeeks = await weekRowsOf(lone.workspaceId);
    await list(lone, '2026-03-02');
    expect(await planRowsOf(lone.workspaceId)).toEqual({
      plans: [],
      versions: [],
      versionGoals: [],
      positions: [],
    });
    expect(await weekRowsOf(lone.workspaceId)).toEqual(loneWeeks);
  });

  it('answers version 0 and no items for a week another Workspace has planned, never an error (AC-3, ADR-011)', async () => {
    const owner = await seed(1);
    const other = await seed(1);
    await confirm(owner, [goal(owner.goalIds[0]!, 60)]);

    await expect(list(other)).resolves.toEqual({
      weekStart: WEEK,
      timeZone: 'UTC',
      version: 0,
      versions: [],
    });
  });

  it('reads a past finalized week, whatever its state (AC-4, BR-020 D40)', async () => {
    const user = await seed(2);
    const [a, b] = user.goalIds as [string, string];
    const past = '2026-03-09';
    clock.set(new Date('2026-03-11T12:00:00.000Z'));
    await confirm(user, [goal(a, 40)], past);
    clock.set(new Date('2026-03-12T12:00:00.000Z'));
    await save(user, 1, [goal(a, 40), goal(b, 20)], past);
    clock.set(NOW);
    await finalizeWeek(user.workspaceId, past);
    expect(await weekRowsOf(user.workspaceId)).toEqual([
      { week_start: past, finalized: true },
    ]);

    const read = await list(user, past);

    expect(read).toMatchObject({ weekStart: past, version: 2 });
    expect(read.versions.map((v) => v.number)).toEqual([2, 1]);
    expect(read.versions[1]!.goals).toEqual([
      expect.objectContaining({ goalId: a, plannedAttention: 40 }),
    ]);
  });
});
