import { randomUUID } from 'node:crypto';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { insertContribution } from '../../../../test/support/contribution-fixtures.js';
import {
  compileAnalyticsTestModule,
  type AnalyticsTestApp,
} from '../../../../test/support/analytics-test-module.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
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
import type { PlanGoal } from '../../focus/application/weekly-plan-repository.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const LATER = new Date('2026-03-19T09:30:00.456Z');
const WEEK = '2026-03-16';
const DAY = '2026-03-17';

const goal = (goalId: string, plannedAttention: number): PlanGoal => ({
  goalId,
  plannedAttention,
});

describe('GetWeekAttention (int, US-06-11-api AC-1..AC-7)', () => {
  let app: AnalyticsTestApp;
  let clock: FakeClock;

  beforeEach(async () => {
    clock = new FakeClock(NOW);
    app = await compileAnalyticsTestModule({ clock });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(count = 4) {
    const user = await createUserWithWorkspace();
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const confirm = (user: { id: string }, goals: PlanGoal[], week = WEEK) =>
    app.confirmFirstPlan.execute({ userId: user.id, week, goals });
  const save = (
    user: { id: string },
    version: number,
    goals: PlanGoal[],
    week = WEEK,
  ) => app.savePlanChanges.execute({ userId: user.id, week, version, goals });
  const read = (user: { id: string }, week = WEEK) =>
    app.getWeekAttention.execute({ userId: user.id, week });
  const track = (
    user: { workspaceId: string },
    goalId: string,
    durationMinutes: number,
    date = DAY,
  ) =>
    insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date,
      durationMinutes,
    });
  const idsOf = (rows: { goalId: string }[]) => rows.map((r) => r.goalId);

  /** v1 [a 40, b 30, c 20]; minutes a 30, b 20, c 10, d 40 (unplanned): tracked 100. */
  async function planned(user: Seeded) {
    const [a, b, c, d] = user.goalIds as [string, string, string, string];
    await confirm(user, [goal(a, 40), goal(b, 30), goal(c, 20)]);
    await track(user, a, 30);
    await track(user, b, 20);
    await track(user, c, 10);
    await track(user, d, 40);
    return { a, b, c, d };
  }

  it('sums only the Contributions of Monday to Sunday, most minutes first, with the zone and the week start (AC-1)', async () => {
    const user = await seed();
    const [a, b, c] = user.goalIds as [string, string, string];
    await track(user, a, 20, '2026-03-16');
    await track(user, a, 5, '2026-03-22');
    await track(user, b, 60, '2026-03-18');
    await track(user, c, 500, '2026-03-15');
    await track(user, c, 700, '2026-03-23');

    const result = await read(user);

    expect(result).toMatchObject({
      weekStart: WEEK,
      timeZone: 'UTC',
      trackedMinutes: 85,
    });
    expect(result.goals.map((g) => [g.goalId, g.minutes])).toEqual([
      [b, 60],
      [a, 25],
    ]);
  });

  it('takes the zone from WeekCalendar.weekOf (AC-1, BR-018)', async () => {
    const user = await seed(1);

    const result = await read(user);
    const week = await app.unitOfWork.run((tx) =>
      app.weekCalendar.weekOf(user.workspaceId, WEEK, tx),
    );

    expect(result.timeZone).toBe(week.timeZone);
    expect(result.weekStart).toBe(week.weekStart);
  });

  it('puts a Goal of v1 and not of v2 in original.goals and in current.unplannedGoals, with the same tracked minutes (AC-3)', async () => {
    const user = await seed();
    const { a, b, c, d } = await planned(user);
    clock.set(LATER);
    await save(user, 1, [goal(a, 40), goal(c, 20)]);

    const result = await read(user);

    expect(result.trackedMinutes).toBe(100);
    expect(result.original).toMatchObject({
      version: 1,
      focusMinutes: 60,
      unplannedMinutes: 40,
      focus: 60,
      unplanned: 40,
    });
    expect(result.current).toMatchObject({
      version: 2,
      focusMinutes: 40,
      unplannedMinutes: 60,
      focus: 40,
      unplanned: 60,
    });
    expect(idsOf(result.original!.goals)).toContain(b);
    expect(idsOf(result.current!.goals)).not.toContain(b);
    expect(
      result.current!.unplannedGoals.map((g) => [g.goalId, g.minutes]),
    ).toEqual([
      [d, 40],
      [b, 20],
    ]);
    expect(idsOf(result.original!.unplannedGoals)).toEqual([d]);
  });

  it('gives each version Goal its stored plannedAttention, minutes and unrounded actual, and every share from the integers (AC-2)', async () => {
    const user = await seed();
    const [a, b] = user.goalIds as [string, string];
    await confirm(user, [goal(a, 40), goal(b, 30)]);
    await track(user, a, 1);
    await track(user, b, 2);

    const result = await read(user);

    expect(result.original!.goals).toEqual([
      expect.objectContaining({
        goalId: a,
        plannedAttention: 40,
        minutes: 1,
        actual: (100 * 1) / 3,
      }),
      expect.objectContaining({
        goalId: b,
        plannedAttention: 30,
        minutes: 2,
        actual: (100 * 2) / 3,
      }),
    ]);
    expect(result.original).toMatchObject({
      focusMinutes: 3,
      unplannedMinutes: 0,
      focus: 100,
      unplanned: 0,
    });
  });

  it('keeps current.version after an order-only save and shows the new position order in both versions, the dropped Goal last (AC-2, D-06-16)', async () => {
    const user = await seed();
    const { a, b, c } = await planned(user);
    clock.set(LATER);
    await save(user, 1, [goal(a, 40), goal(c, 20)]);
    clock.set(new Date('2026-03-20T10:00:00.000Z'));

    await save(user, 2, [goal(c, 20), goal(a, 40)]);
    const result = await read(user);

    expect(result.original!.version).toBe(1);
    expect(result.current!.version).toBe(2);
    expect(idsOf(result.current!.goals)).toEqual([c, a]);
    expect(idsOf(result.original!.goals)).toEqual([c, a, b]);
  });

  it('gives original and current the same content for a plan with one version (AC-3)', async () => {
    const user = await seed();
    await planned(user);

    const result = await read(user);

    expect(result.current).toEqual(result.original);
    expect(result.original!.version).toBe(1);
  });

  it('counts the Goals that were archived, Completed, moved to an archived Project or renamed after the confirm, and shows their live state on every row kind (AC-1, BR-022)', async () => {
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
    await confirm(user, [goal(a, 30), goal(b, 30)]);
    await track(user, a, 10);
    await track(user, b, 20);
    await track(user, c, 30);
    await track(user, legacy, 40);
    await db().query(`UPDATE app.goals SET archived_at = now() WHERE id = $1`, [
      a,
    ]);
    await db().query(`UPDATE app.goals SET name = 'Renamed B' WHERE id = $1`, [
      b,
    ]);
    await db().query(
      `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
      [c],
    );
    await db().query(
      `UPDATE app.projects SET archived_at = now() WHERE id = $1`,
      [oldProject],
    );

    const result = await read(user);

    expect(result.trackedMinutes).toBe(100);
    const rowIn = (rows: { goalId: string }[], goalId: string) =>
      rows.find((r) => r.goalId === goalId);
    expect(rowIn(result.goals, a)).toMatchObject({
      archived: true,
      minutes: 10,
    });
    expect(rowIn(result.goals, b)).toMatchObject({ name: 'Renamed B' });
    expect(rowIn(result.goals, c)).toMatchObject({ completed: true });
    expect(rowIn(result.goals, legacy)).toMatchObject({
      project: { id: oldProject, name: 'Old', archived: true },
    });
    expect(rowIn(result.original!.goals, a)).toMatchObject({
      archived: true,
      plannedAttention: 30,
    });
    expect(rowIn(result.original!.goals, b)).toMatchObject({
      name: 'Renamed B',
    });
    expect(rowIn(result.current!.unplannedGoals, c)).toMatchObject({
      completed: true,
      archived: false,
    });
    expect(rowIn(result.current!.unplannedGoals, legacy)).toMatchObject({
      name: 'Legacy',
      project: { id: oldProject, archived: true },
    });
  });

  it('keeps both versions with minutes 0 and every share null for a confirmed plan and no Contributions (AC-4)', async () => {
    const user = await seed();
    const [a, b] = user.goalIds as [string, string];
    await confirm(user, [goal(a, 40), goal(b, 30)]);

    const result = await read(user);

    const empty = {
      version: 1,
      focusMinutes: 0,
      unplannedMinutes: 0,
      focus: null,
      unplanned: null,
      unplannedGoals: [],
    };
    expect(result).toMatchObject({ trackedMinutes: 0, goals: [] });
    expect(result.original).toMatchObject(empty);
    expect(result.current).toMatchObject(empty);
    expect(
      result.original!.goals.map((g) => [g.goalId, g.minutes, g.actual]),
    ).toEqual([
      [a, 0, null],
      [b, 0, null],
    ]);
  });

  it('answers null versions and the minutes for a week without a plan, three Goals with two equal minutes ordered by goalId (AC-1, AC-5)', async () => {
    const user = await seed(3);
    const [a, b, c] = user.goalIds as [string, string, string];
    await track(user, b, 20);
    await track(user, c, 50);
    await track(user, a, 20);

    const result = await read(user);

    expect(result.original).toBeNull();
    expect(result.current).toBeNull();
    expect(result.trackedMinutes).toBe(90);
    expect(result.goals.map((g) => [g.goalId, g.minutes])).toEqual([
      [c, 50],
      [a, 20],
      [b, 20],
    ]);
  });

  it('answers null versions, 0 minutes and no goals to a user of another Workspace, whatever the owner planned and tracked (AC-5, NFR-002)', async () => {
    const owner = await seed();
    await planned(owner);
    const other = await seed(1);

    const result = await read(other);

    expect(result).toEqual({
      weekStart: WEEK,
      timeZone: 'UTC',
      trackedMinutes: 0,
      goals: [],
      original: null,
      current: null,
      dayMinutes: [],
    });
  });

  it('reflects a Contribution added, edited in minutes, moved out of the week and deleted, changing no plan row (AC-6, WF-AC-39)', async () => {
    const user = await seed(2);
    const [a, b] = user.goalIds as [string, string];
    await confirm(user, [goal(a, 40), goal(b, 30)]);
    const plan = await planRowsOf(user.workspaceId);
    const create = (goalId: string, durationMinutes: number) =>
      app.createContribution.execute({
        userId: user.id,
        goalId,
        date: DAY,
        durationMinutes,
        note: null,
        requestId: randomUUID(),
      });

    const added = (await create(a, 30)).contribution;
    expect((await read(user)).trackedMinutes).toBe(30);
    expect(await planRowsOf(user.workspaceId)).toEqual(plan);

    const edited = await app.updateContribution.execute({
      userId: user.id,
      contributionId: added.id,
      date: DAY,
      durationMinutes: 45,
      note: null,
      version: added.version,
    });
    const afterEdit = await read(user);
    expect(afterEdit.trackedMinutes).toBe(45);
    expect(afterEdit.original!.goals[0]).toMatchObject({
      goalId: a,
      minutes: 45,
    });
    expect(await planRowsOf(user.workspaceId)).toEqual(plan);

    await app.updateContribution.execute({
      userId: user.id,
      contributionId: edited.id,
      date: '2026-03-10',
      durationMinutes: 45,
      note: null,
      version: edited.version,
    });
    const afterMove = await read(user);
    expect(afterMove.trackedMinutes).toBe(0);
    expect(afterMove.original!.focus).toBeNull();
    expect(await planRowsOf(user.workspaceId)).toEqual(plan);

    const second = (await create(b, 15)).contribution;
    expect((await read(user)).trackedMinutes).toBe(15);
    await app.deleteContribution.execute({
      userId: user.id,
      contributionId: second.id,
    });
    expect((await read(user)).trackedMinutes).toBe(0);
    expect(await planRowsOf(user.workspaceId)).toEqual(plan);
  });

  it('writes no plan, position or week row when it reads, for a planned and an unplanned week (AC-6, R13)', async () => {
    const user = await seed();
    await planned(user);
    const plan = await planRowsOf(user.workspaceId);
    const weeks = await weekRowsOf(user.workspaceId);

    await read(user);
    await read(user, '2026-03-30');
    await read(user, '2026-03-02');

    expect(await planRowsOf(user.workspaceId)).toEqual(plan);
    expect(await weekRowsOf(user.workspaceId)).toEqual(weeks);
  });

  it('reads a finalized past week as it is (AC-7)', async () => {
    const user = await seed();
    const [a, b] = user.goalIds as [string, string];
    const past = '2026-03-09';
    clock.set(new Date('2026-03-11T12:00:00.000Z'));
    await confirm(user, [goal(a, 40)], past);
    await track(user, a, 30, '2026-03-10');
    await track(user, b, 10, '2026-03-12');
    clock.set(NOW);
    await finalizeWeek(user.workspaceId, past);
    const weeks = await weekRowsOf(user.workspaceId);

    const result = await read(user, past);

    expect(result).toMatchObject({ weekStart: past, trackedMinutes: 40 });
    expect(result.original).toMatchObject({
      version: 1,
      focusMinutes: 30,
      unplannedMinutes: 10,
      focus: 75,
      unplanned: 25,
    });
    expect(await weekRowsOf(user.workspaceId)).toEqual(weeks);
  });

  it('answers through the WeekAttention contract the same value as the use case, in the caller transaction (AC-7)', async () => {
    const user = await seed();
    const { a, b, c, d } = await planned(user);

    const viaUseCase = await read(user);
    const viaContract = await app.unitOfWork.run(async (tx) =>
      app.weekAttention.of(
        {
          caller: { userId: user.id, workspaceId: user.workspaceId },
          week: await app.weekCalendar.weekOf(user.workspaceId, WEEK, tx),
        },
        tx,
      ),
    );

    // The rows of the minutes read have no order.
    const byGoalId = (rows: { goalId: string }[]) =>
      [...rows].sort((x, y) => x.goalId.localeCompare(y.goalId));
    const { dayMinutes: contractRows, ...contractRest } = viaContract;
    const { dayMinutes: useCaseRows, ...useCaseRest } = viaUseCase;
    expect(viaUseCase).toHaveProperty('dayMinutes');
    expect(byGoalId(useCaseRows)).toEqual([
      { goalId: a, date: DAY, minutes: 30 },
      { goalId: b, date: DAY, minutes: 20 },
      { goalId: c, date: DAY, minutes: 10 },
      { goalId: d, date: DAY, minutes: 40 },
    ]);
    expect(byGoalId(contractRows)).toEqual(byGoalId(useCaseRows));
    expect(contractRest).toEqual(useCaseRest);
  });
});
