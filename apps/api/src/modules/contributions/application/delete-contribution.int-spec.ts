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
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { insertWeek } from '../../../../test/support/week-fixtures.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalProjectArchivedError,
} from '../../goals/contracts/index.js';
import { WeekFinalizedError } from '../../weeks/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';

// FakeClock starts at 2026-01-01 (UTC): 2025-12-30 is a Tuesday of the week of Monday 2025-12-29.
const DATE = '2025-12-30';
const MONDAY = '2025-12-29';

describe('DeleteContribution against the database (int, US-04-08-api AC-1, AC-2, AC-4)', () => {
  let app: ContributionsTestApp;

  beforeEach(async () => {
    app = await compileContributionsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(
    options: {
      projectArchived?: boolean;
      goalArchived?: boolean;
      goalStatus?: 'active' | 'completed';
    } = {},
  ) {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      archived: options.goalArchived,
      status: options.goalStatus,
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
  type Seeded = Awaited<ReturnType<typeof seed>>;

  const commandOf = (seeded: Seeded, overrides: object = {}) => ({
    userId: seeded.id,
    contributionId: seeded.contributionId,
    ...overrides,
  });

  it('deletes the row of an open week (AC-1)', async () => {
    const seeded = await seed();

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).resolves.toBeUndefined();

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([]);
  });

  it('refuses a Completed Goal with GoalCompletedError and the row stays (AC-2, D-05-16)', async () => {
    const seeded = await seed({ goalStatus: 'completed' });
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).rejects.toBeInstanceOf(GoalCompletedError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('answers the archived reasons and the finalized week before a Completed Goal (AC-3)', async () => {
    const archivedProject = await seed({
      projectArchived: true,
      goalStatus: 'completed',
    });
    await expect(
      app.deleteContribution.execute(commandOf(archivedProject)),
    ).rejects.toBeInstanceOf(GoalProjectArchivedError);

    const archivedGoal = await seed({
      goalArchived: true,
      goalStatus: 'completed',
    });
    await expect(
      app.deleteContribution.execute(commandOf(archivedGoal)),
    ).rejects.toBeInstanceOf(GoalArchivedError);

    const finalized = await seed({ goalStatus: 'completed' });
    await insertWeek(finalized.workspaceId, MONDAY, true);
    await expect(
      app.deleteContribution.execute(commandOf(finalized)),
    ).rejects.toBeInstanceOf(WeekFinalizedError);
  });

  it('refuses a finalized week with WeekFinalizedError and the row stays (AC-2)', async () => {
    const seeded = await seed();
    await insertWeek(seeded.workspaceId, MONDAY, true);
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).rejects.toBeInstanceOf(WeekFinalizedError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('refuses an archived Project with GoalProjectArchivedError and the row stays (AC-2)', async () => {
    const seeded = await seed({ projectArchived: true });
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).rejects.toBeInstanceOf(GoalProjectArchivedError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('refuses an archived Goal with GoalArchivedError and the row stays (AC-2)', async () => {
    const seeded = await seed({ goalArchived: true });
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).rejects.toBeInstanceOf(GoalArchivedError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('answers the Project refusal when Project and Goal are both archived (AC-2)', async () => {
    const seeded = await seed({ projectArchived: true, goalArchived: true });

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).rejects.toBeInstanceOf(GoalProjectArchivedError);
  });

  it('answers the finalized week before an archived Project or Goal (AC-2, CON-AC-28)', async () => {
    const seeded = await seed({ projectArchived: true, goalArchived: true });
    await insertWeek(seeded.workspaceId, MONDAY, true);

    await expect(
      app.deleteContribution.execute(commandOf(seeded)),
    ).rejects.toBeInstanceOf(WeekFinalizedError);
  });

  it('refuses a Contribution of another Workspace with WorkspaceAccessDeniedError and the row stays (AC-4)', async () => {
    const seeded = await seed();
    const stranger = await createUserWithWorkspace();
    const before = await contributionRowsOf(seeded.workspaceId);

    await expect(
      app.deleteContribution.execute(
        commandOf(seeded, { userId: stranger.id }),
      ),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('refuses an unknown id with WorkspaceResourceNotFoundError("contribution") (AC-3)', async () => {
    const seeded = await seed();

    const error = await app.deleteContribution
      .execute(commandOf(seeded, { contributionId: randomUUID() }))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'contribution',
    );
  });
});
