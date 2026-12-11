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
const OTHER_DATE = '2025-12-23';
const OTHER_MONDAY = '2025-12-22';
const THIRD_DATE = '2025-12-16';

describe('UpdateContribution against concurrent writers (int, US-04-07-api AC-2, AC-4, NFR-003, ADR-014)', () => {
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
    return { ...user, projectId, goalId, contributionId };
  }

  const commandOf = (
    seeded: { id: string; contributionId: string },
    overrides: object = {},
  ) => ({
    userId: seeded.id,
    contributionId: seeded.contributionId,
    date: OTHER_DATE,
    durationMinutes: 90,
    note: 'Edited' as string | null,
    version: 1,
    ...overrides,
  });

  /** Runs `hold` in an open transaction on its own connection, starts the edit, and answers it, wrapped so awaiting the helper does not await the edit, once `hold` commits. */
  async function editWaitingFor(
    seeded: { id: string; contributionId: string },
    hold: (statement: (sql: string) => Promise<unknown>) => Promise<unknown>,
    overrides: object = {},
  ) {
    const holder = await db().connect();
    let finished = false;
    try {
      await holder.query('BEGIN');
      await hold((sql) => holder.query(sql));
      const edit = app.updateContribution.execute(commandOf(seeded, overrides));
      let settled = false;
      void edit.then(
        () => (settled = true),
        () => (settled = true),
      );
      expect(
        await waitsForLock(0, () => settled),
        'the edit must wait for the uncommitted writer',
      ).toBe(true);
      expect(settled, 'the edit must not finish before the commit').toBe(false);
      await holder.query('COMMIT');
      finished = true;
      return { edit };
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }
  }

  /**
   * Runs `hold` in an open transaction on its own connection and commits it right after the edit's
   * load returns, so it lands between the load and the week locks (spec Test levels); answers the
   * settled edit. Nothing is asserted about waiting: whether the write waits depends on its version.
   */
  async function editAfterCommitOnLoad(
    seeded: { id: string; contributionId: string },
    hold: (statement: (sql: string) => Promise<unknown>) => Promise<unknown>,
    overrides: object = {},
  ) {
    const holder = await db().connect();
    let committed = false;
    try {
      await holder.query('BEGIN');
      await hold((sql) => holder.query(sql));
      const load = app.contributions.findById.bind(app.contributions);
      vi.spyOn(app.contributions, 'findById').mockImplementationOnce(
        async (...args) => {
          const stored = await load(...args);
          await holder.query('COMMIT');
          committed = true;
          return stored;
        },
      );
      const edit = app.updateContribution.execute(commandOf(seeded, overrides));
      await edit.then(
        () => undefined,
        () => undefined,
      );
      expect(committed, 'the concurrent edit must commit after the load').toBe(
        true,
      );
      return { edit };
    } finally {
      if (!committed) await holder.query('ROLLBACK');
      holder.release();
    }
  }

  const finalizing =
    (workspaceId: string, monday: string) =>
    (statement: (sql: string) => Promise<unknown>) =>
      statement(
        `UPDATE app.weeks SET finalized_at = now()
        WHERE workspace_id = '${workspaceId}' AND week_start = '${monday}'::date`,
      );

  it.each([
    ['the week of the new date', OTHER_MONDAY],
    ['the week of the stored date', MONDAY],
  ])(
    'a finalization holding %s: the edit waits, then fails with WeekFinalizedError and the row stays (AC-2, CON-AC-41)',
    async (_what, monday) => {
      const seeded = await seed();
      await insertWeek(seeded.workspaceId, MONDAY);
      await insertWeek(seeded.workspaceId, OTHER_MONDAY);
      const before = await contributionRowsOf(seeded.workspaceId);

      const { edit } = await editWaitingFor(
        seeded,
        finalizing(seeded.workspaceId, monday),
      );

      await expect(edit).rejects.toBeInstanceOf(WeekFinalizedError);
      expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
    },
    20_000,
  );

  it('a finalization that starts while the edit is open waits until the edit commits, then finds the moved row (AC-4, CON-AC-41)', async () => {
    const seeded = await seed();
    await insertWeek(seeded.workspaceId, MONDAY);
    await insertWeek(seeded.workspaceId, OTHER_MONDAY);
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let reachWrite!: () => void;
    const reached = new Promise<void>((resolve) => (reachWrite = resolve));

    const edit = app.unitOfWork.run((tx) =>
      app.contributionGate.run(
        {
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
          goalId: seeded.goalId,
          date: OTHER_DATE,
          weekDates: [DATE, OTHER_DATE],
          goalState: 'existing',
        },
        async () => {
          reachWrite();
          await released;
          return app.contributions.update(
            {
              id: seeded.contributionId,
              workspaceId: seeded.workspaceId,
              version: 1,
              expectedDate: DATE,
              date: OTHER_DATE,
              durationMinutes: 90,
              note: 'Edited',
            },
            tx,
          );
        },
        tx,
      ),
    );
    void edit.catch(() => undefined);
    await Promise.race([reached, edit]);

    const finalizer = await db().connect();
    let finalized: Promise<unknown> | undefined;
    try {
      await finalizer.query('BEGIN');
      let settled = false;
      finalized = finalizer
        .query(
          `SELECT 1 FROM app.weeks
            WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE`,
          [seeded.workspaceId, OTHER_MONDAY],
        )
        .then(() => (settled = true));
      expect(
        await waitsForLock(0, () => settled),
        'the finalization must wait for the edit lock',
      ).toBe(true);
      expect(settled).toBe(false);

      release();
      await edit;
      await finalized;
      await finalizer.query('COMMIT');
    } finally {
      release();
      await finalized?.catch(() => undefined);
      await finalizer.query('ROLLBACK').catch(() => undefined);
      finalizer.release();
    }

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([
      expect.objectContaining({ date: OTHER_DATE, version: 2 }),
    ]);
  }, 20_000);

  it('an edit racing a delete: the edit waits for the row, then fails with WorkspaceResourceNotFoundError("contribution") (AC-5)', async () => {
    const seeded = await seed();

    const { edit } = await editWaitingFor(seeded, async (statement) => {
      await statement(
        `DELETE FROM app.contributions WHERE id = '${seeded.contributionId}'`,
      );
    });

    const error = await edit.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'contribution',
    );
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  // With the version it read, the concurrent edit is still uncommitted and the write must wait for
  // it. With the moved row's version, a write against the uncommitted edit matches nothing in the
  // committed snapshot and takes no row lock, so the concurrent edit commits right after the load
  // instead and only the outcome is asserted.
  it.each([
    ['the version it read', 1, editWaitingFor],
    ["the moved row's version", 2, editAfterCommitOnLoad],
  ])(
    'a concurrent edit that moved the date to another week after the load: the edit fails with StaleContributionWriteError, writing nothing, with %s (AC-4, CON-AC-41)',
    async (_what, version, race) => {
      const seeded = await seed();

      const { edit } = await race(
        seeded,
        async (statement) => {
          await statement(
            `UPDATE app.contributions SET date = '${THIRD_DATE}'::date, version = version + 1
              WHERE id = '${seeded.contributionId}'`,
          );
        },
        { version },
      );

      await expect(edit).rejects.toBeInstanceOf(StaleContributionWriteError);
      expect(await contributionRowsOf(seeded.workspaceId)).toEqual([
        expect.objectContaining({
          date: THIRD_DATE,
          duration_minutes: 15,
          note: 'First',
          version: 2,
        }),
      ]);
    },
    20_000,
  );
});
