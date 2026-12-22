import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  archivedWithProjectColumnExists,
  goalRowsOf,
  goalTransitionsOf,
  insertGoal,
} from '../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../test/support/identity-fixtures.js';
import { waitsForLock } from '../../../test/support/goal-status-race.js';
import {
  createUserWithWorkspace,
  insertProject,
  projectRowOf,
} from '../../../test/support/project-fixtures.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../modules/workspaces/contracts/index.js';

const UNKNOWN = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NOW = new Date('2026-03-05T10:00:00.000Z');

describe('Archive Project / Restore Project workflow (integration, US-06-22-api)', () => {
  let app: GoalsTestApp;
  let clock: FakeClock;

  beforeEach(async () => {
    clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const seed = (workspaceId: string, archived = false) =>
    insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 2,
      archived,
    });

  const seedGoals = async (workspaceId: string, projectId: string) => {
    const run = await insertGoal({
      workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
    });
    const swim = await insertGoal({
      workspaceId,
      projectId,
      name: 'Swim',
      nameKey: 'swim',
      priority: 3,
      status: 'completed',
      progress: 100,
    });
    return { run, swim };
  };

  const snapshot = async (projectId: string, goalIds: string[]) => ({
    project: await projectRowOf(projectId),
    goals: await goalRowsOf(projectId),
    transitions: await Promise.all(goalIds.map((id) => goalTransitionsOf(id))),
  });

  it('archives then restores the Project and its Goals, each step version + 1, archived_at from the Clock (AC-1, AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);
    const { run, swim } = await seedGoals(user.workspaceId, id);

    await expect(
      app.archiveProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ id, status: 'archived', version: 2 });

    expect((await projectRowOf(id))!.archived_at).toEqual(NOW);
    expect(await goalRowsOf(id)).toMatchObject([
      { id: run, archived_at: NOW, version: 2, status: 'active' },
      { id: swim, archived_at: NOW, version: 2, status: 'completed' },
    ]);
    expect(await goalTransitionsOf(run)).toMatchObject([{ kind: 'archived' }]);

    await expect(
      app.restoreProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ id, status: 'active', version: 3 });

    expect((await projectRowOf(id))!.archived_at).toBeNull();
    expect(await goalRowsOf(id)).toMatchObject([
      { id: run, archived_at: null, version: 3, status: 'active' },
      { id: swim, archived_at: null, version: 3, status: 'completed' },
    ]);
    expect((await goalTransitionsOf(swim)).map((row) => row.kind)).toEqual([
      'archived',
      'restored',
    ]);
  });

  it('answers the current Project and changes no Project, Goal or history row on a repeat of either transition (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);
    const { run, swim } = await seedGoals(user.workspaceId, id);
    const untouched = await snapshot(id, [run, swim]);
    await expect(
      app.restoreProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ status: 'active', version: 1 });
    expect(await snapshot(id, [run, swim])).toEqual(untouched);

    await app.archiveProject.execute({ userId: user.id, projectId: id });
    const archived = await snapshot(id, [run, swim]);
    expect(archived.goals.map((row) => row.archived_at)).toEqual([NOW, NOW]);
    await expect(
      app.archiveProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ status: 'archived', version: 2 });

    expect(await snapshot(id, [run, swim])).toEqual(archived);
  });

  it('lets two concurrent archives both answer the Archived Project and bumps the Project and each Goal once (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);
    const { run, swim } = await seedGoals(user.workspaceId, id);

    const results = await Promise.all([
      app.archiveProject.execute({ userId: user.id, projectId: id }),
      app.archiveProject.execute({ userId: user.id, projectId: id }),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'archived',
      'archived',
    ]);
    expect((await projectRowOf(id))!.version).toBe(2);
    expect((await goalRowsOf(id)).map((row) => row.version)).toEqual([2, 2]);
    expect(await goalTransitionsOf(run)).toHaveLength(1);
    expect(await goalTransitionsOf(swim)).toHaveLength(1);
  });

  it.each(['archiveProject', 'restoreProject'] as const)(
    "%s rejects another Workspace's Project with WorkspaceAccessDeniedError and leaves Project and Goals unchanged (AC-3)",
    async (name) => {
      const owner = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      const id = await seed(owner.workspaceId, name === 'restoreProject');
      const { run, swim } = await seedGoals(owner.workspaceId, id);
      const before = await snapshot(id, [run, swim]);

      await expect(
        app[name].execute({ userId: other.id, projectId: id }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
      expect(await snapshot(id, [run, swim])).toEqual(before);
    },
  );

  it.each(['archiveProject', 'restoreProject'] as const)(
    '%s rejects an unknown ID with WorkspaceResourceNotFoundError (AC-3)',
    async (name) => {
      const user = await createUserWithWorkspace();

      await expect(
        app[name].execute({ userId: user.id, projectId: UNKNOWN }),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
    },
  );

  it.each(['archiveProject', 'restoreProject'] as const)(
    '%s reads the clock only after the Project row lock is granted: the instant is the one after the holder ends (AC-3)',
    async (name) => {
      const restoring = name === 'restoreProject';
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, restoring);
      const goal = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: id,
        name: 'Run',
        nameKey: 'run',
        priority: 2,
        archived: restoring,
        archivedWithProject: restoring,
      });
      const later = new Date('2026-03-06T10:00:00.000Z');
      let outcome: Promise<unknown> | undefined;
      let settled = false;
      let waiting = false;

      await app.unitOfWork.run(async (tx) => {
        await app.projects.findForShare(id, tx);
        outcome = app[name].execute({ userId: user.id, projectId: id });
        void outcome.then(
          () => (settled = true),
          () => (settled = true),
        );
        waiting = await waitsForLock(0, () => settled);
        clock.set(later);
      });

      expect(waiting, 'the use case must wait for the Project row lock').toBe(
        true,
      );
      await expect(outcome).resolves.toMatchObject({ id });
      const kind = restoring ? 'restored' : 'archived';
      const transitions = await goalTransitionsOf(goal);
      expect(transitions[transitions.length - 1]).toMatchObject({ kind });
      expect(transitions[transitions.length - 1]!.occurred_at).toEqual(later);
      if (!restoring) {
        expect((await projectRowOf(id))!.archived_at).toEqual(later);
      }
    },
    20_000,
  );

  describe('failure part-way (AC-3)', () => {
    const failure = new Error('goal half failed after its write');

    it('Archive: rolls back the Project, the Goals and their history and rethrows the same error', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const { run, swim } = await seedGoals(user.workspaceId, id);
      const before = await snapshot(id, [run, swim]);
      const real = app.goalArchiving.archiveWithProject.bind(app.goalArchiving);
      Object.assign(app.goalArchiving, {
        archiveWithProject: async (...args: Parameters<typeof real>) => {
          await real(...args);
          throw failure;
        },
      });

      await expect(
        app.archiveProject.execute({ userId: user.id, projectId: id }),
      ).rejects.toBe(failure);

      expect(await snapshot(id, [run, swim])).toEqual(before);
    });

    it('Restore: rolls back the Project, the Goals and their history and rethrows the same error', async () => {
      expect(
        await archivedWithProjectColumnExists(),
        'the migration adds goals.archived_with_project',
      ).toBe(true);
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, true);
      const marked = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: id,
        name: 'Run',
        nameKey: 'run',
        priority: 2,
        archived: true,
        archivedWithProject: true,
      });
      const before = await snapshot(id, [marked]);
      const real = app.goalArchiving.restoreWithProject.bind(app.goalArchiving);
      Object.assign(app.goalArchiving, {
        restoreWithProject: async (...args: Parameters<typeof real>) => {
          await real(...args);
          throw failure;
        },
      });

      await expect(
        app.restoreProject.execute({ userId: user.id, projectId: id }),
      ).rejects.toBe(failure);

      expect(await snapshot(id, [marked])).toEqual(before);
    });
  });
});
