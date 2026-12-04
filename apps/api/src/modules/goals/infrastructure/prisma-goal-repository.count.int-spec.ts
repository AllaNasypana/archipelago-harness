import { randomUUID } from 'node:crypto';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

describe('PrismaGoalRepository.countByProject (int, US-03-09-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const count = (workspaceId: string) =>
    app.unitOfWork.run((tx) => app.goals.countByProject(workspaceId, tx));

  const project = (workspaceId: string, name: string, archived = false) =>
    insertProject({
      workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
      archived,
    });

  const goal = (
    workspaceId: string,
    projectId: string,
    name: string,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId,
      projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
      ...options,
    });

  it('counts Active, Completed, archived Active and archived Completed Goals of a Project (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const projectId = await project(user.workspaceId, 'Health');
    await goal(user.workspaceId, projectId, 'Run');
    await goal(user.workspaceId, projectId, 'Swim', {
      status: 'completed',
      progress: 100,
    });
    await goal(user.workspaceId, projectId, 'Walk', { archived: true });
    await goal(user.workspaceId, projectId, 'Row', {
      archived: true,
      status: 'completed',
      progress: 100,
    });

    expect(await count(user.workspaceId)).toEqual([
      { projectId, goalCount: 4 },
    ]);
  });

  it('counts the Goals of an archived Project (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const projectId = await project(user.workspaceId, 'Old', true);
    await goal(user.workspaceId, projectId, 'Run');
    await goal(user.workspaceId, projectId, 'Swim', { archived: true });

    expect(await count(user.workspaceId)).toEqual([
      { projectId, goalCount: 2 },
    ]);
  });

  it('returns goalCount as a JS number, not a bigint (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const projectId = await project(user.workspaceId, 'Health');
    await goal(user.workspaceId, projectId, 'Run');

    const [row] = await count(user.workspaceId);

    expect(typeof row!.goalCount).toBe('number');
    expect(typeof row!.projectId).toBe('string');
  });

  it('leaves out a Project without Goals (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const withGoal = await project(user.workspaceId, 'Health');
    await project(user.workspaceId, 'Empty');
    await goal(user.workspaceId, withGoal, 'Run');

    expect(await count(user.workspaceId)).toEqual([
      { projectId: withGoal, goalCount: 1 },
    ]);
  });

  it('answers [] for a Workspace without Goals (AC-2, AC-3)', async () => {
    const user = await createUserWithWorkspace();
    await project(user.workspaceId, 'Empty');

    expect(await count(user.workspaceId)).toEqual([]);
    expect(await count(randomUUID())).toEqual([]);
  });

  it('never counts the Goals of another Workspace (AC-3)', async () => {
    const mine = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();
    const myProject = await project(mine.workspaceId, 'Health');
    const otherProject = await project(other.workspaceId, 'Health');
    await goal(mine.workspaceId, myProject, 'Run');
    await goal(other.workspaceId, otherProject, 'Run');
    await goal(other.workspaceId, otherProject, 'Swim');

    expect(await count(mine.workspaceId)).toEqual([
      { projectId: myProject, goalCount: 1 },
    ]);
    expect(await count(other.workspaceId)).toEqual([
      { projectId: otherProject, goalCount: 2 },
    ]);
  });

  it('orders the rows by projectId as a uuid (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const ids = await Promise.all(
      ['Alpha', 'Beta', 'Gamma', 'Delta'].map((name) =>
        project(user.workspaceId, name),
      ),
    );
    for (const [index, id] of ids.entries()) {
      for (let n = 0; n <= index; n++) {
        await goal(user.workspaceId, id, `Goal ${n}`);
      }
    }

    const rows = await count(user.workspaceId);

    expect(rows.map((row) => row.projectId)).toEqual([...ids].sort());
    expect(rows).toHaveLength(4);
    expect(new Set(rows.map((row) => row.goalCount))).toEqual(
      new Set([1, 2, 3, 4]),
    );
  });
});
