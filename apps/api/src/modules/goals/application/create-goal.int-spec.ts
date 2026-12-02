import { randomUUID } from 'node:crypto';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  goalRowsOf,
  insertGoal,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import type { Priority } from '../../../common/priority.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import {
  GoalNameTakenError,
  GoalProjectArchivedError,
} from '../domain/errors.js';

describe('CreateGoal (int, US-03-01-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(options: { archived?: boolean } = {}) {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.archived,
    });
    return { ...user, projectId };
  }

  const execute = (
    seeded: { id: string; projectId: string },
    overrides: Partial<{
      projectId: string;
      name: string;
      priority: Priority;
    }> = {},
  ) =>
    app.createGoal.execute({
      userId: seeded.id,
      projectId: seeded.projectId,
      name: 'Run',
      description: null,
      priority: 'P1',
      deadline: null,
      ...overrides,
    });

  it("stores the Goal with the caller's Workspace, which is the Project's (AC-1, AC-7)", async () => {
    const seeded = await seed();

    const view = await execute(seeded);

    expect(view).toMatchObject({
      projectId: seeded.projectId,
      status: 'active',
      archived: false,
      progress: 0,
      version: 1,
    });
    const rows = await goalRowsOf(seeded.projectId);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.workspace_id).toBe(seeded.workspaceId);
  });

  describe('name uniqueness (AC-3, AC-4)', () => {
    it('rejects an equal name key with GoalNameTakenError (AC-3)', async () => {
      const seeded = await seed();
      await execute(seeded);

      await expect(execute(seeded, { name: 'RUN' })).rejects.toBeInstanceOf(
        GoalNameTakenError,
      );
      expect(await goalRowsOf(seeded.projectId)).toHaveLength(1);
    });

    it("counts an archived Goal's name key as taken (AC-3, D10)", async () => {
      const seeded = await seed();
      await insertGoal({
        workspaceId: seeded.workspaceId,
        projectId: seeded.projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 1,
        archived: true,
      });

      await expect(execute(seeded)).rejects.toBeInstanceOf(GoalNameTakenError);
    });

    it('accepts the same name in another Project of the Workspace (AC-3)', async () => {
      const seeded = await seed();
      const other = await insertProject({
        workspaceId: seeded.workspaceId,
        name: 'Work',
        nameKey: 'work',
        priority: 2,
      });
      await execute(seeded);

      await expect(
        execute(seeded, { projectId: other }),
      ).resolves.toMatchObject({ projectId: other, name: 'Run' });
    });

    it('leaves one row and one GoalNameTakenError for two concurrent creates (AC-4)', async () => {
      const seeded = await seed();

      const results = await Promise.allSettled([
        execute(seeded),
        execute(seeded),
      ]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const rejected = results.filter((r) => r.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0]!.reason).toBeInstanceOf(GoalNameTakenError);
      expect(await goalRowsOf(seeded.projectId)).toHaveLength(1);
    });

    it('rethrows a CHECK violation of the insert instead of mapping it (AC-3)', async () => {
      const seeded = await seed();

      const error: unknown = await execute(seeded, {
        priority: 'P4' as Priority,
      }).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(GoalNameTakenError);
      expect((error as Error).message).toMatch(/23514|goals_priority_check/);
      expect(await goalRowsOf(seeded.projectId)).toEqual([]);
    });
  });

  describe('the Project (AC-5, AC-7)', () => {
    it("refuses another Workspace's Project and creates nothing (AC-5, AC-7)", async () => {
      const seeded = await seed();
      const intruder = await createUserWithWorkspace();

      await expect(
        execute({ id: intruder.id, projectId: seeded.projectId }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

      expect(await goalRowsOf(seeded.projectId)).toEqual([]);
    });

    it('refuses an unknown Project (AC-5)', async () => {
      const seeded = await seed();

      await expect(
        execute(seeded, { projectId: randomUUID() }),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
    });

    it('refuses an Archived Project, even when the name is taken, and creates nothing (AC-5)', async () => {
      const seeded = await seed({ archived: true });
      await insertGoal({
        workspaceId: seeded.workspaceId,
        projectId: seeded.projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 1,
      });

      await expect(execute(seeded)).rejects.toBeInstanceOf(
        GoalProjectArchivedError,
      );
      expect(await goalRowsOf(seeded.projectId)).toHaveLength(1);
    });
  });
});
