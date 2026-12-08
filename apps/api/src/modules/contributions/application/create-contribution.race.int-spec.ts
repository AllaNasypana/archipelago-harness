import { randomUUID } from 'node:crypto';
import { contributionRowsOf } from '../../../../test/support/contribution-fixtures.js';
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
import {
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import {
  GoalArchivedError,
  GoalProjectArchivedError,
} from '../../goals/contracts/index.js';
import { WeekFinalizedError } from '../../weeks/contracts/index.js';

// FakeClock starts at 2026-01-01 (UTC), so 2025-12-30 is a past Tuesday of the week of Monday 2025-12-29.
const DATE = '2025-12-30';
const MONDAY = '2025-12-29';

describe('CreateContribution against concurrent writers (int, US-04-04-api AC-7, NFR-003, ADR-014)', () => {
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
    return { ...user, projectId, goalId };
  }

  const commandOf = (seeded: { id: string; goalId: string }) => ({
    userId: seeded.id,
    goalId: seeded.goalId,
    date: DATE,
    durationMinutes: 30,
    note: null,
    requestId: randomUUID(),
  });

  /** Runs `hold` in an open transaction on its own connection, starts Create, and answers it, wrapped so awaiting the helper does not await Create, once `hold` commits. */
  async function createWaitingFor(
    seeded: { id: string; goalId: string },
    hold: (statement: (sql: string) => Promise<unknown>) => Promise<void>,
  ) {
    const holder = await db().connect();
    let finished = false;
    try {
      await holder.query('BEGIN');
      await hold((sql) => holder.query(sql));
      const create = app.createContribution.execute(commandOf(seeded));
      let settled = false;
      void create.then(
        () => (settled = true),
        () => (settled = true),
      );
      expect(
        await waitsForLock(0, () => settled),
        'Create must wait for the uncommitted writer',
      ).toBe(true);
      expect(settled, 'Create must not finish before the commit').toBe(false);
      await holder.query('COMMIT');
      finished = true;
      return { create };
    } finally {
      if (!finished) await holder.query('ROLLBACK');
      holder.release();
    }
  }

  it('(a) a finalization holding the week row: Create waits, then fails with WeekFinalizedError and stores nothing (AC-7)', async () => {
    const seeded = await seed();
    await insertWeek(seeded.workspaceId, MONDAY);

    const { create } = await createWaitingFor(seeded, async (statement) => {
      await statement(
        `UPDATE app.weeks SET finalized_at = now()
          WHERE workspace_id = '${seeded.workspaceId}' AND week_start = '${MONDAY}'::date`,
      );
    });

    await expect(create).rejects.toBeInstanceOf(WeekFinalizedError);
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  it('(b) an archive of the Project in flight: Create waits, then fails with GoalProjectArchivedError and stores nothing (AC-7)', async () => {
    const seeded = await seed();

    const { create } = await createWaitingFor(seeded, async (statement) => {
      await statement(
        `UPDATE app.projects SET archived_at = now(), version = version + 1
          WHERE id = '${seeded.projectId}'`,
      );
    });

    await expect(create).rejects.toBeInstanceOf(GoalProjectArchivedError);
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  it('(b) an archive of the Goal in flight: Create waits, then fails with GoalArchivedError and stores nothing (AC-7)', async () => {
    const seeded = await seed();

    const { create } = await createWaitingFor(seeded, async (statement) => {
      await statement(
        `UPDATE app.goals SET archived_at = now(), version = version + 1
          WHERE id = '${seeded.goalId}'`,
      );
    });

    await expect(create).rejects.toBeInstanceOf(GoalArchivedError);
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  it('(c) a finalization that starts while Create is open waits until Create commits, then finds the row (AC-7)', async () => {
    const seeded = await seed();
    await insertWeek(seeded.workspaceId, MONDAY);
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let reachWrite!: () => void;
    const reached = new Promise<void>((resolve) => (reachWrite = resolve));

    const create = app.unitOfWork.run((tx) =>
      app.contributionGate.run(
        {
          caller: { userId: seeded.id, workspaceId: seeded.workspaceId },
          goalId: seeded.goalId,
          date: DATE,
          weekDates: [DATE],
          goalState: 'new',
        },
        async (goal) => {
          reachWrite();
          await released;
          return app.contributions.create(
            {
              workspaceId: seeded.workspaceId,
              goalId: goal.goalId,
              date: DATE,
              durationMinutes: 30,
              note: null,
              requestId: randomUUID(),
            },
            tx,
          );
        },
        tx,
      ),
    );
    void create.catch(() => undefined);
    await Promise.race([reached, create]);

    const finalizer = await db().connect();
    let finalized: Promise<unknown> | undefined;
    try {
      await finalizer.query('BEGIN');
      let settled = false;
      finalized = finalizer
        .query(
          `SELECT 1 FROM app.weeks
            WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE`,
          [seeded.workspaceId, MONDAY],
        )
        .then(() => (settled = true));
      expect(
        await waitsForLock(0, () => settled),
        'the finalization must wait for the Create lock',
      ).toBe(true);
      expect(settled).toBe(false);

      release();
      await create;
      await finalized;
      await finalizer.query(
        `UPDATE app.weeks SET finalized_at = now()
          WHERE workspace_id = $1 AND week_start = $2::date`,
        [seeded.workspaceId, MONDAY],
      );
      await finalizer.query('COMMIT');
    } finally {
      release();
      await finalized?.catch(() => undefined);
      await finalizer.query('ROLLBACK').catch(() => undefined);
      finalizer.release();
    }

    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(1);
    expect(await weekRowsOf(seeded.workspaceId)).toEqual([
      { week_start: MONDAY, finalized: true },
    ]);
  }, 20_000);
  it('(d) two simultaneous first requests with one requestId: one created, one repeat, equal id, one row, no error (AC-1, US-04-16-api)', async () => {
    const seeded = await seed();
    const command = commandOf(seeded);

    const results = await Promise.all([
      app.createContribution.execute(command),
      app.createContribution.execute(command),
    ]);

    expect(
      results
        .map((result) => result.created)
        .sort((a, b) => Number(a) - Number(b)),
    ).toEqual([false, true]);
    expect(results[0]!.contribution.id).toBe(results[1]!.contribution.id);
    expect(results[0]!.contribution).toEqual(results[1]!.contribution);
    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(1);
  }, 20_000);

  it('(d) a later repeat of the same requestId answers the stored row after the week was finalized (AC-4, US-04-16-api)', async () => {
    const seeded = await seed();
    const command = commandOf(seeded);
    const first = await app.createContribution.execute(command);
    await db().query(
      `INSERT INTO app.weeks (workspace_id, week_start, finalized_at)
       VALUES ($1, $2::date, now())
       ON CONFLICT (workspace_id, week_start) DO UPDATE SET finalized_at = now()`,
      [seeded.workspaceId, MONDAY],
    );

    const repeat = await app.createContribution.execute({
      ...command,
      durationMinutes: 99,
    });

    expect(repeat.created).toBe(false);
    expect(repeat.contribution).toEqual(first.contribution);
  }, 20_000);
});
