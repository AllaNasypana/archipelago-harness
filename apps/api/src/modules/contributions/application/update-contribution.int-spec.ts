import { randomUUID } from 'node:crypto';
import {
  contributionRowsOf,
  insertContribution,
} from '../../../../test/support/contribution-fixtures.js';
import {
  compileContributionsTestModule,
  type ContributionsTestApp,
} from '../../../../test/support/contributions-test-module.js';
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
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { GoalArchivedError } from '../../goals/contracts/index.js';
import { WeekFinalizedError } from '../../weeks/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { StaleContributionWriteError } from '../domain/errors.js';

// FakeClock starts at 2026-01-01 (UTC): 2025-12-30 is a Tuesday of the week of Monday 2025-12-29,
// 2025-12-23 a Tuesday of the week of Monday 2025-12-22.
const DATE = '2025-12-30';
const MONDAY = '2025-12-29';
const OTHER_DATE = '2025-12-23';
const OTHER_MONDAY = '2025-12-22';

describe('UpdateContribution against the database (int, US-04-07-api AC-1, AC-2, AC-4, AC-5)', () => {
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
    const id = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: DATE,
      durationMinutes: 15,
      note: 'First',
    });
    return { ...user, projectId, goalId, contributionId: id };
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

  it('moves the row to another open week: new values, version + 1, same Goal (AC-1, AC-2)', async () => {
    const seeded = await seed();

    const view = await app.updateContribution.execute(commandOf(seeded));

    expect(view).toEqual({
      id: seeded.contributionId,
      goalId: seeded.goalId,
      projectId: seeded.projectId,
      date: OTHER_DATE,
      durationMinutes: 90,
      note: 'Edited',
      version: 2,
    });
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([
      expect.objectContaining({
        id: seeded.contributionId,
        goal_id: seeded.goalId,
        date: OTHER_DATE,
        duration_minutes: 90,
        note: 'Edited',
        version: 2,
      }),
    ]);
  });

  it('edits inside one open week, writing unchanged values too (AC-1, AC-2)', async () => {
    const seeded = await seed();

    const view = await app.updateContribution.execute(
      commandOf(seeded, { date: DATE, durationMinutes: 15, note: 'First' }),
    );

    expect(view.version).toBe(2);
    expect(view.date).toBe(DATE);
  });

  it.each([
    ['the week of the stored date', MONDAY],
    ['the week of the new date', OTHER_MONDAY],
  ])(
    'refuses with WeekFinalizedError and changes nothing when %s is finalized (AC-2)',
    async (_what, finalizedMonday) => {
      const seeded = await seed();
      await insertWeek(seeded.workspaceId, finalizedMonday, true);
      const before = await contributionRowsOf(seeded.workspaceId);

      await expect(
        app.updateContribution.execute(commandOf(seeded)),
      ).rejects.toBeInstanceOf(WeekFinalizedError);

      expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
    },
  );

  it('refuses an edit inside a finalized week (AC-2, AC-4)', async () => {
    const seeded = await seed();
    await insertWeek(seeded.workspaceId, MONDAY, true);

    await expect(
      app.updateContribution.execute(commandOf(seeded, { date: DATE })),
    ).rejects.toBeInstanceOf(WeekFinalizedError);
    expect(await weekRowsOf(seeded.workspaceId)).toEqual([
      { week_start: MONDAY, finalized: true },
    ]);
  });

  it('refuses a stale version with StaleContributionWriteError and changes nothing (AC-4)', async () => {
    const seeded = await seed();
    await app.updateContribution.execute(commandOf(seeded));
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.updateContribution.execute(
        commandOf(seeded, { date: DATE, version: 1 }),
      ),
    ).rejects.toBeInstanceOf(StaleContributionWriteError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('answers the Goal refusal, not the stale one, for an archived Goal with a stale version (AC-4, D-04-30)', async () => {
    const seeded = await seed();
    await db().query(
      'UPDATE app.goals SET archived_at = now(), version = version + 1 WHERE id = $1',
      [seeded.goalId],
    );

    await expect(
      app.updateContribution.execute(commandOf(seeded, { version: 9 })),
    ).rejects.toBeInstanceOf(GoalArchivedError);
  });

  it('refuses a Contribution of another Workspace with WorkspaceAccessDeniedError and changes nothing (AC-5)', async () => {
    const seeded = await seed();
    const stranger = await createUserWithWorkspace();
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.updateContribution.execute(commandOf({ ...seeded, id: stranger.id })),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('refuses an unknown id with WorkspaceResourceNotFoundError("contribution") (AC-5)', async () => {
    const seeded = await seed();

    const error = await app.updateContribution
      .execute(commandOf(seeded, { contributionId: randomUUID() }))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'contribution',
    );
  });
});
