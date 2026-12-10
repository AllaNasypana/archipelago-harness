import {
  contributionRowsOf,
  insertContribution,
} from '../../../../test/support/contribution-fixtures.js';
import {
  compileContributionsTestModule,
  type ContributionsTestApp,
} from '../../../../test/support/contributions-test-module.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import { waitsForLock } from '../../../../test/support/goal-status-race.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { insertWeek } from '../../../../test/support/week-fixtures.js';
import { WeekFinalizedError } from '../../weeks/contracts/index.js';
import { WorkspaceResourceNotFoundError } from '../../workspaces/contracts/index.js';
import { StaleContributionWriteError } from '../domain/errors.js';

// FakeClock starts at 2026-01-01 (UTC); every date below is a past Tuesday of its Monday's week.
const DATE = '2025-12-30';
const MONDAY = '2025-12-29';
const THIRD_DATE = '2025-12-16';

describe('DeleteContribution against concurrent writers (int, US-04-08-api AC-3, AC-4, NFR-003, ADR-014)', () => {
  let app: ContributionsTestApp;

  beforeEach(async () => {
    app = await compileContributionsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed() {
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
    });
    const contributionId = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: DATE,
      durationMinutes: 15,
      note: 'First',
    });
    const otherId = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: DATE,
      durationMinutes: 20,
      note: 'Second',
    });
    return { ...user, projectId, goalId, contributionId, otherId };
  }
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const commandOf = (
    seeded: Seeded,
    contributionId = seeded.contributionId,
  ) => ({
    userId: seeded.id,
    contributionId,
  });

  it('a finalization that starts while the delete is open waits until the delete commits, then a later delete is refused with WeekFinalizedError (AC-4, CON-AC-41)', async () => {
    const seeded = await seed();
    await insertWeek(seeded.workspaceId, MONDAY);
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let reachWrite!: () => void;
    const reached = new Promise<void>((resolve) => (reachWrite = resolve));

    const running = app.unitOfWork.run((tx) =>
      app.contributionGate.run(
        {
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
          goalId: seeded.goalId,
          date: null,
          weekDates: [DATE],
          goalState: 'existing',
        },
        async () => {
          reachWrite();
          await released;
          return app.contributions.delete(
            {
              id: seeded.contributionId,
              workspaceId: seeded.workspaceId,
              expectedDate: DATE,
            },
            tx,
          );
        },
        tx,
      ),
    );
    void running.catch(() => undefined);
    await Promise.race([reached, running]);

    const finalizer = await db().connect();
    let finalized: Promise<unknown> | undefined;
    try {
      await finalizer.query('BEGIN');
      let settled = false;
      finalized = finalizer
        .query(
          `UPDATE app.weeks SET finalized_at = now()
            WHERE workspace_id = $1 AND week_start = $2::date`,
          [seeded.workspaceId, MONDAY],
        )
        .then(() => (settled = true));
      expect(
        await waitsForLock(0, () => settled),
        'the finalization must wait for the delete lock',
      ).toBe(true);
      expect(settled).toBe(false);

      release();
      await running;
      await finalized;
      await finalizer.query('COMMIT');
    } finally {
      release();
      await finalized?.catch(() => undefined);
      await finalizer.query('ROLLBACK').catch(() => undefined);
      finalizer.release();
    }

    await expect(
      app.deleteContribution.execute(commandOf(seeded, seeded.otherId)),
    ).rejects.toBeInstanceOf(WeekFinalizedError);
    expect(
      (await contributionRowsOf(seeded.workspaceId)).map((row) => row.id),
    ).toEqual([seeded.otherId]);
  }, 20_000);

  it('a delete racing an edit that moved the date: the delete waits for the row, then fails with StaleContributionWriteError and the row stays (AC-3, NFR-003)', async () => {
    const seeded = await seed();
    const holder = await db().connect();
    let finished = false;
    let deletion!: Promise<void>;
    try {
      await holder.query('BEGIN');
      await holder.query(
        `UPDATE app.contributions SET date = '${THIRD_DATE}'::date, version = version + 1
          WHERE id = '${seeded.contributionId}'`,
      );
      deletion = app.deleteContribution.execute(commandOf(seeded));
      let settled = false;
      void deletion.then(
        () => (settled = true),
        () => (settled = true),
      );
      expect(
        await waitsForLock(0, () => settled),
        'the delete must wait for the uncommitted edit',
      ).toBe(true);
      expect(settled, 'the delete must not finish before the commit').toBe(
        false,
      );
      await holder.query('COMMIT');
      finished = true;
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }

    await expect(deletion).rejects.toBeInstanceOf(StaleContributionWriteError);
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: seeded.contributionId,
          date: THIRD_DATE,
          version: 2,
        }),
      ]),
    );
  }, 20_000);

  it('two concurrent deletes of one row: one succeeds, the other fails with WorkspaceResourceNotFoundError("contribution") (AC-3)', async () => {
    const seeded = await seed();

    const results = await Promise.allSettled([
      app.deleteContribution.execute(commandOf(seeded)),
      app.deleteContribution.execute(commandOf(seeded)),
    ]);

    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.reason).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(
      (await contributionRowsOf(seeded.workspaceId)).map((row) => row.id),
    ).toEqual([seeded.otherId]);
  }, 20_000);
});
