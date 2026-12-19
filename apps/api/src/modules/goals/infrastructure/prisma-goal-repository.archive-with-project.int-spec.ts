import {
  archivedWithProjectColumnExists,
  goalRowsOf,
  goalTransitionsOf,
  insertGoal,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

const AT = new Date('2026-03-04T05:06:07.123Z');
const EARLIER = new Date('2026-02-01T08:00:00.000Z');

describe('PrismaGoalRepository.archiveWithProject / restoreWithProject (int, US-06-22-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed() {
    const user = await createUserWithWorkspace();
    const project = (name: string) =>
      insertProject({
        workspaceId: user.workspaceId,
        name,
        nameKey: name.toLowerCase(),
        priority: 1,
      });
    const projectId = await project('Health');
    const otherProjectId = await project('Work');
    const goal = (
      id: string,
      name: string,
      options: Partial<Parameters<typeof insertGoal>[0]> = {},
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId: id,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
        ...options,
      });
    return { ...user, projectId, otherProjectId, goal };
  }

  const archiveSet = (projectId: string, workspaceId: string, at = AT) =>
    app.unitOfWork.run((tx) =>
      app.goals.archiveWithProject(projectId, workspaceId, at, tx),
    );
  const restoreSet = (projectId: string, workspaceId: string, at = AT) =>
    app.unitOfWork.run((tx) =>
      app.goals.restoreWithProject(projectId, workspaceId, at, tx),
    );

  it('archives the Active and Completed Goals of the Project, skips an archived one and touches no other Project or Workspace (AC-1)', async () => {
    const seeded = await seed();
    const stranger = await seed();
    const run = await seeded.goal(seeded.projectId, 'Run', { progress: 40 });
    const swim = await seeded.goal(seeded.projectId, 'Swim', {
      status: 'completed',
      progress: 100,
    });
    const alone = await seeded.goal(seeded.projectId, 'Alone', {
      archived: true,
      archivedAt: EARLIER,
    });
    const elsewhere = await seeded.goal(seeded.otherProjectId, 'Walk');
    const foreign = await stranger.goal(stranger.projectId, 'Run');
    const untouched = {
      alone: await goalRowsOf(seeded.projectId).then((rows) =>
        rows.find((row) => row.id === alone),
      ),
      other: await goalRowsOf(seeded.otherProjectId),
      foreign: await goalRowsOf(stranger.projectId),
    };

    const changed = await archiveSet(seeded.projectId, seeded.workspaceId);

    expect(changed).toEqual([run, swim].sort());
    const rows = await goalRowsOf(seeded.projectId);
    expect(rows.find((row) => row.id === run)).toMatchObject({
      archived_at: AT,
      archived_with_project: true,
      version: 2,
      status: 'active',
      progress: 40,
    });
    expect(rows.find((row) => row.id === swim)).toMatchObject({
      archived_at: AT,
      archived_with_project: true,
      version: 2,
      status: 'completed',
      progress: 100,
    });
    expect(rows.find((row) => row.id === alone)).toEqual(untouched.alone);
    expect(await goalRowsOf(seeded.otherProjectId)).toEqual(untouched.other);
    expect(await goalRowsOf(stranger.projectId)).toEqual(untouched.foreign);
    expect(await goalTransitionsOf(run)).toEqual([
      { kind: 'archived', occurred_at: AT, workspace_id: seeded.workspaceId },
    ]);
    expect(await goalTransitionsOf(alone)).toEqual([]);
    expect(await goalTransitionsOf(elsewhere)).toEqual([]);
    expect(await goalTransitionsOf(foreign)).toEqual([]);
  });

  it('answers the changed IDs in ascending order (AC-1)', async () => {
    const seeded = await seed();
    const ids = [
      await seeded.goal(seeded.projectId, 'Run'),
      await seeded.goal(seeded.projectId, 'Swim'),
      await seeded.goal(seeded.projectId, 'Jump'),
    ];

    expect(await archiveSet(seeded.projectId, seeded.workspaceId)).toEqual(
      [...ids].sort(),
    );
  });

  it('answers [] and writes no history for a Project without a Goal to archive (AC-1, AC-3)', async () => {
    const seeded = await seed();
    const alone = await seeded.goal(seeded.projectId, 'Alone', {
      archived: true,
    });
    const before = await goalRowsOf(seeded.projectId);

    expect(await archiveSet(seeded.projectId, seeded.workspaceId)).toEqual([]);

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    expect(await goalTransitionsOf(alone)).toEqual([]);
  });

  it('does not match a Project of another Workspace by the caller Workspace (R12)', async () => {
    const seeded = await seed();
    const stranger = await seed();
    await seeded.goal(seeded.projectId, 'Run');
    const before = await goalRowsOf(seeded.projectId);

    expect(await archiveSet(seeded.projectId, stranger.workspaceId)).toEqual(
      [],
    );

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
  });

  it('restores only the Goals marked as archived with the Project, with a restored row each at the instant (AC-2)', async () => {
    expect(
      await archivedWithProjectColumnExists(),
      'the migration adds goals.archived_with_project',
    ).toBe(true);
    const seeded = await seed();
    const marked = await seeded.goal(seeded.projectId, 'Run', {
      archived: true,
      archivedWithProject: true,
      progress: 40,
    });
    const done = await seeded.goal(seeded.projectId, 'Swim', {
      archived: true,
      archivedWithProject: true,
      status: 'completed',
      progress: 100,
    });
    const alone = await seeded.goal(seeded.projectId, 'Alone', {
      archived: true,
      archivedWithProject: false,
    });
    const aloneBefore = (await goalRowsOf(seeded.projectId)).find(
      (row) => row.id === alone,
    );

    const changed = await restoreSet(seeded.projectId, seeded.workspaceId);

    expect(changed).toEqual([marked, done].sort());
    const rows = await goalRowsOf(seeded.projectId);
    expect(rows.find((row) => row.id === marked)).toMatchObject({
      archived_at: null,
      archived_with_project: false,
      version: 2,
      status: 'active',
      progress: 40,
    });
    expect(rows.find((row) => row.id === done)).toMatchObject({
      archived_at: null,
      archived_with_project: false,
      version: 2,
      status: 'completed',
      progress: 100,
    });
    expect(rows.find((row) => row.id === alone)).toEqual(aloneBefore);
    expect(await goalTransitionsOf(marked)).toEqual([
      { kind: 'restored', occurred_at: AT, workspace_id: seeded.workspaceId },
    ]);
    expect(await goalTransitionsOf(alone)).toEqual([]);
  });

  it('answers [] and writes no history when no Goal is marked (AC-2)', async () => {
    const seeded = await seed();
    const alone = await seeded.goal(seeded.projectId, 'Alone', {
      archived: true,
    });
    const before = await goalRowsOf(seeded.projectId);

    expect(await restoreSet(seeded.projectId, seeded.workspaceId)).toEqual([]);

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    expect(await goalTransitionsOf(alone)).toEqual([]);
  });

  it('rolls the Goals and history back with the transaction (AC-3)', async () => {
    const seeded = await seed();
    const run = await seeded.goal(seeded.projectId, 'Run');
    const before = await goalRowsOf(seeded.projectId);

    await expect(
      app.unitOfWork.run(async (tx) => {
        await app.goals.archiveWithProject(
          seeded.projectId,
          seeded.workspaceId,
          AT,
          tx,
        );
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    expect(await goalTransitionsOf(run)).toEqual([]);
  });
});

describe('PrismaGoalRepository maps archived_with_project (int, US-06-23-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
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
    const goal = (
      name: string,
      options: Partial<Parameters<typeof insertGoal>[0]>,
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
        ...options,
      });
    return {
      ...user,
      projectId,
      marked: await goal('Marked', {
        archivedAt: EARLIER,
        archivedWithProject: true,
      }),
      own: await goal('Own', { archivedAt: EARLIER }),
      active: await goal('Active', {}),
    };
  }

  it('findById answers true for a marked Goal and false for an own-archived and an Active one (AC-4)', async () => {
    const seeded = await seed();

    const found = await Promise.all(
      [seeded.marked, seeded.own, seeded.active].map((id) =>
        app.unitOfWork.run((tx) => app.goals.findById(id, tx)),
      ),
    );

    expect(found.map((row) => row?.goal.archivedWithProject)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('list answers the mark of each item in the archived and all views (AC-4)', async () => {
    const seeded = await seed();

    const items = await app.unitOfWork.run((tx) =>
      app.goals.list(
        {
          workspaceId: seeded.workspaceId,
          view: 'all',
          status: null,
          projectId: null,
          priority: null,
          after: null,
          take: 100,
        },
        tx,
      ),
    );

    expect(
      Object.fromEntries(
        items.map((item) => [item.name, item.archivedWithProject]),
      ),
    ).toEqual({ Marked: true, Own: false, Active: false });
  });

  it('update RETURNING answers false for the Active Goal it edits (AC-4)', async () => {
    const seeded = await seed();

    const view = await app.unitOfWork.run((tx) =>
      app.goals.update(
        {
          id: seeded.active,
          version: 1,
          name: 'Active 2',
          nameKey: 'active 2',
          description: null,
          priority: 'P2',
          deadline: null,
        },
        tx,
      ),
    );

    expect(view).toMatchObject({ archived: false, archivedWithProject: false });
  });

  it('a transition RETURNING answers false after Archive of an Active Goal and after Restore of a marked one (AC-4)', async () => {
    const seeded = await seed();

    const archived = await app.unitOfWork.run((tx) =>
      app.goals.archive(seeded.active, AT, tx),
    );
    const restored = await app.unitOfWork.run((tx) =>
      app.goals.restore(seeded.marked, AT, tx),
    );

    expect(archived).toMatchObject({
      archived: true,
      archivedWithProject: false,
    });
    expect(restored).toMatchObject({
      archived: false,
      archivedWithProject: false,
    });
  });
});
