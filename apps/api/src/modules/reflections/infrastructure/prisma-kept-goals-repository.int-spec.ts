import {
  compileAnalyticsTestModule,
  type AnalyticsTestApp,
} from '../../../../test/support/analytics-test-module.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import { seedGoals } from '../../../../test/support/weekly-plan-fixtures.js';
import { PrismaKeptGoalsRepository } from './prisma-kept-goals-repository.js';

const PAST = '2026-03-09';
const OLDER = '2026-03-02';

async function seed() {
  const { workspaceId } = await createUserWithWorkspace();
  const { projectId, goalIds } = await seedGoals(workspaceId, 2);
  return { workspaceId, projectId, goalIds: goalIds as [string, string] };
}

/** A raw row, to probe the table's own constraints. */
const insertRow = (
  workspaceId: string,
  weekStart: string,
  goalId: string,
  projectId: string,
) =>
  db().query(
    'INSERT INTO app.reflection_goals (workspace_id, week_start, goal_id, goal_name, ' +
      'goal_completed, goal_archived, project_id, project_name, project_archived) ' +
      "VALUES ($1, $2::date, $3, 'Run', false, false, $4, 'Health', false)",
    [workspaceId, weekStart, goalId, projectId],
  );

describe('PrismaKeptGoalsRepository (integration, US-08-10-api)', () => {
  let app: AnalyticsTestApp;

  beforeAll(async () => {
    app = await compileAnalyticsTestModule({ clock: new FakeClock() });
  });

  afterEach(cleanIdentity);

  afterAll(async () => {
    await closeIdentityDb();
    await app?.moduleRef.close();
  });

  it('finds the kept values of the asked Workspace and week only (AC-1)', async () => {
    const repository = new PrismaKeptGoalsRepository();
    const own = await seed();
    const other = await seed();
    const goal = (
      seeded: typeof own,
      index: 0 | 1,
      name: string,
      state: { completed: boolean; archived: boolean },
    ) => ({
      goalId: seeded.goalIds[index],
      name,
      ...state,
      project: { id: seeded.projectId, name: 'Kept', archived: true },
    });
    const goals = [
      goal(own, 0, 'First', { completed: true, archived: false }),
      goal(own, 1, 'Second', { completed: false, archived: true }),
    ];
    const none = { completed: false, archived: false };

    await app.unitOfWork.run(async (tx) => {
      const insert = (
        workspaceId: string,
        weekStart: string,
        kept: typeof goals,
      ) => repository.insertAll({ workspaceId, weekStart, goals: kept }, tx);
      await insert(own.workspaceId, PAST, goals);
      await insert(own.workspaceId, OLDER, [goal(own, 0, 'Older', none)]);
    });
    // Its own transaction: one transaction writes rows of one Workspace only (pattern 06).
    await app.unitOfWork.run((tx) =>
      repository.insertAll(
        {
          workspaceId: other.workspaceId,
          weekStart: PAST,
          goals: [goal(other, 0, 'Other', none)],
        },
        tx,
      ),
    );
    const found = await app.unitOfWork.run((tx) =>
      repository.find({ workspaceId: own.workspaceId, weekStart: PAST }, tx),
    );

    expect([...found].sort((a, b) => a.goalId.localeCompare(b.goalId))).toEqual(
      goals,
    );
  });

  it('refuses a week that starts on a Tuesday (AC-5)', async () => {
    const { workspaceId, projectId, goalIds } = await seed();

    await expect(
      insertRow(workspaceId, '2026-03-10', goalIds[0], projectId),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('refuses a second row of one Workspace, week and Goal (AC-5)', async () => {
    const { workspaceId, projectId, goalIds } = await seed();
    await insertRow(workspaceId, PAST, goalIds[0], projectId);

    await expect(
      insertRow(workspaceId, PAST, goalIds[0], projectId),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('refuses a Goal of another Workspace (AC-5)', async () => {
    const own = await seed();
    const other = await seed();

    await expect(
      insertRow(own.workspaceId, PAST, other.goalIds[0], other.projectId),
    ).rejects.toMatchObject({ code: '23503' });
  });
});
