import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  goalRowsOf,
  insertGoal,
  progressEventsOf,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { WeekFinalizedError } from '../../weeks/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalProgressUnchangedError,
  GoalProjectArchivedError,
  GoalStaleWriteError,
} from '../domain/errors.js';

// A Wednesday; its Monday in the UTC Workspace is 2026-01-05.
const NOW = new Date('2026-01-07T09:30:00.123Z');
const MONDAY = '2026-01-05';
const EARLIER_MONDAY = '2025-12-29';

describe('UpdateGoalProgress against locked Goals and weeks (int, US-05-03-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule({ clock: new FakeClock(NOW) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(options: Partial<Parameters<typeof insertGoal>[0]> = {}) {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 40,
      ...options,
    });
    return { ...user, projectId, goalId };
  }

  type Seeded = Awaited<ReturnType<typeof seed>>;

  const update = (seeded: Seeded, overrides: object = {}) =>
    app.updateGoalProgress.execute({
      userId: seeded.id,
      goalId: seeded.goalId,
      progress: 60,
      note: null,
      version: 1,
      ...overrides,
    });

  const versionOf = async (seeded: Seeded) =>
    (await goalRowsOf(seeded.projectId))[0]!.version;

  /** Goal row, its Events and the Workspace's week rows: what "nothing is written" compares. */
  const snapshotOf = async (seeded: Seeded) => ({
    goal: await goalRowsOf(seeded.projectId),
    events: await progressEventsOf(seeded.goalId),
    weeks: await weekRowsOf(seeded.workspaceId),
  });

  async function expectRefused(
    seeded: Seeded,
    error: new (...args: never[]) => unknown,
    overrides: object = {},
  ) {
    const before = await snapshotOf(seeded);

    await expect(update(seeded, overrides)).rejects.toBeInstanceOf(error);

    expect(await snapshotOf(seeded)).toEqual(before);
  }

  describe('a refusal writes nothing (AC-6)', () => {
    it('refuses a Completed Goal with GoalCompletedError (AC-1)', async () => {
      const seeded = await seed({ status: 'completed', progress: 100 });

      await expectRefused(seeded, GoalCompletedError);
    });

    it('refuses an Archived Goal with GoalArchivedError (AC-2)', async () => {
      const seeded = await seed({ archived: true });

      await expectRefused(seeded, GoalArchivedError);
    });

    it('refuses a Goal of an archived Project with GoalProjectArchivedError (AC-2)', async () => {
      const seeded = await seed();
      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });

      await expectRefused(seeded, GoalProjectArchivedError);
    });

    it('refuses a finalized week with WeekFinalizedError and keeps the seeded week row as seeded (AC-3)', async () => {
      const seeded = await seed();
      await insertWeek(seeded.workspaceId, MONDAY, true);

      await expectRefused(seeded, WeekFinalizedError);

      expect(await weekRowsOf(seeded.workspaceId)).toEqual([
        { week_start: MONDAY, finalized: true },
      ]);
    });

    it('lets a finalized week win over every Goal state (AC-3, AC-4)', async () => {
      const seeded = await seed({
        archived: true,
        status: 'completed',
        progress: 100,
      });
      await insertWeek(seeded.workspaceId, MONDAY, true);
      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });

      await expectRefused(seeded, WeekFinalizedError, { version: 9 });
    });

    it('refuses a stale version with GoalStaleWriteError and leaves no week row (AC-4)', async () => {
      const seeded = await seed();

      await expectRefused(seeded, GoalStaleWriteError, { version: 5 });

      expect(await weekRowsOf(seeded.workspaceId)).toEqual([]);
    });

    it('refuses the stored value with GoalProgressUnchangedError and leaves no week row (AC-4)', async () => {
      const seeded = await seed();

      await expectRefused(seeded, GoalProgressUnchangedError, {
        progress: 40,
      });

      expect(await weekRowsOf(seeded.workspaceId)).toEqual([]);
    });

    it('answers the state of the Goal, not stale_write, for a Completed Goal with another version (AC-4)', async () => {
      const seeded = await seed({ status: 'completed', progress: 100 });

      await expectRefused(seeded, GoalCompletedError, {
        version: 7,
        progress: 100,
      });
    });
  });

  describe('archiving the Project (AC-2)', () => {
    it('keeps the status of the Goal, archives it with the Project and raises its version once (US-06-22-api AC-1)', async () => {
      const seeded = await seed();
      const before = (await goalRowsOf(seeded.projectId))[0]!;

      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });

      const after = (await goalRowsOf(seeded.projectId))[0]!;
      expect(after).toMatchObject({
        status: before.status,
        progress: before.progress,
        version: before.version + 1,
      });
      expect(after.archived_at).not.toBeNull();
    });

    it('answers the Project, not the Goal, when both are archived (AC-2, AC-4)', async () => {
      const seeded = await seed({ archived: true });
      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });

      await expectRefused(seeded, GoalProjectArchivedError);
    });
  });

  describe('Reopen (AC-1)', () => {
    it('updates with the version re-read after Reopen', async () => {
      const seeded = await seed({ status: 'completed', progress: 100 });
      await app.reopenGoal.execute({
        userId: seeded.id,
        goalId: seeded.goalId,
      });

      const result = await update(seeded, { version: await versionOf(seeded) });

      expect(result).toMatchObject({ progress: 60, status: 'active' });
      expect(await progressEventsOf(seeded.goalId)).toHaveLength(1);
    });

    it('refuses the version from before Reopen with GoalStaleWriteError', async () => {
      const seeded = await seed({ status: 'completed', progress: 100 });
      await app.reopenGoal.execute({
        userId: seeded.id,
        goalId: seeded.goalId,
      });

      await expectRefused(seeded, GoalStaleWriteError, { version: 1 });
    });
  });

  describe('Restore re-enables updates only when Goal and Project are both eligible (AC-7)', () => {
    it('still refuses goal_archived after Restore Project when the Goal is archived too (a)', async () => {
      const seeded = await seed({ archived: true });
      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      await app.restoreProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });

      await expectRefused(seeded, GoalArchivedError);
    });

    it('updates with the version re-read after Restore Project, which raised it with the Project archive (b, US-06-22-api AC-2)', async () => {
      const seeded = await seed();
      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      await app.restoreProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });

      expect(await versionOf(seeded)).toBe(3);
      await expectRefused(seeded, GoalStaleWriteError, { version: 1 });
      const result = await update(seeded, { version: 3 });

      expect(result).toMatchObject({ progress: 60, version: 4 });
    });

    it('updates with the re-read version after Restore Goal, and refuses the old one with GoalStaleWriteError (c)', async () => {
      const seeded = await seed({ archived: true });
      await app.restoreGoal.execute({
        userId: seeded.id,
        goalId: seeded.goalId,
      });
      const reread = await versionOf(seeded);
      expect(reread).toBe(2);

      await expectRefused(seeded, GoalStaleWriteError, { version: 1 });
      const result = await update(seeded, { version: reread });

      expect(result).toMatchObject({ progress: 60, version: 3 });
    });

    it('updates after Restore Project then Restore Goal (d)', async () => {
      const seeded = await seed({ archived: true });
      await app.archiveProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      await app.restoreProject.execute({
        userId: seeded.id,
        projectId: seeded.projectId,
      });
      await app.restoreGoal.execute({
        userId: seeded.id,
        goalId: seeded.goalId,
      });

      const result = await update(seeded, { version: await versionOf(seeded) });

      expect(result).toMatchObject({ progress: 60 });
    });
  });

  describe('finalized weeks (AC-3)', () => {
    it('succeeds with only earlier weeks finalized: the Event is in the open current week', async () => {
      const seeded = await seed();
      await insertWeek(seeded.workspaceId, EARLIER_MONDAY, true);

      await update(seeded);

      expect((await progressEventsOf(seeded.goalId))[0]!.occurred_at).toEqual(
        NOW,
      );
      expect(await weekRowsOf(seeded.workspaceId)).toEqual([
        { week_start: EARLIER_MONDAY, finalized: true },
        { week_start: MONDAY, finalized: false },
      ]);
    });
  });
});
