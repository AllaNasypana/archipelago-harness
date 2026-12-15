import { randomUUID } from 'node:crypto';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

describe('PrismaGoalRepository.prioritiesOf (int, US-06-05-api AC-2, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const prioritiesOf = (goalIds: string[], workspaceId: string) =>
    app.unitOfWork.run((tx) =>
      app.goals.prioritiesOf(goalIds, workspaceId, tx),
    );

  const byId = <T extends { id: string }>(rows: T[]) =>
    [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));

  async function seed() {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goal = (
      name: string,
      priority: number,
      options: Partial<Parameters<typeof insertGoal>[0]> = {},
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name.toLowerCase(),
        priority,
        ...options,
      });
    return { ...user, projectId, goal };
  }

  it('answers the priority and the Project of an Active, a Completed and an archived Goal alike (AC-2)', async () => {
    const { workspaceId, projectId, goal } = await seed();
    const active = await goal('Active', 1);
    const completed = await goal('Done', 2, {
      status: 'completed',
      progress: 100,
    });
    const archived = await goal('Gone', 3, { archived: true });

    const rows = await prioritiesOf([active, completed, archived], workspaceId);

    expect(byId(rows)).toEqual(
      byId([
        { id: active, priority: 'P1', projectId },
        { id: completed, priority: 'P2', projectId },
        { id: archived, priority: 'P3', projectId },
      ]),
    );
  });

  it('answers the Goals of an archived Project too (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const old = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
      archived: true,
    });
    const id = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: old,
      name: 'Legacy',
      nameKey: 'legacy',
      priority: 2,
    });

    await expect(prioritiesOf([id], user.workspaceId)).resolves.toEqual([
      { id, priority: 'P2', projectId: old },
    ]);
  });

  it('leaves out the Goal of another Workspace and an unknown ID (AC-5)', async () => {
    const mine = await seed();
    const theirs = await seed();
    const own = await mine.goal('Own', 2);
    const foreign = await theirs.goal('Theirs', 1);

    const rows = await prioritiesOf(
      [own, foreign, randomUUID()],
      mine.workspaceId,
    );

    expect(rows).toEqual([
      { id: own, priority: 'P2', projectId: mine.projectId },
    ]);
  });

  it('answers nothing for no IDs (AC-2)', async () => {
    const { workspaceId } = await seed();

    await expect(prioritiesOf([], workspaceId)).resolves.toEqual([]);
  });
});
