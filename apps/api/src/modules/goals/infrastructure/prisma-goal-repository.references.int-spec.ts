import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  insertGoal,
  insertGoalTransition,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

const CREATED = new Date('2026-03-01T08:09:10.123Z');
const UNKNOWN_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c99';
const LOCK_NOT_AVAILABLE = '55P03';

describe('PrismaGoalRepository.findForShare / transitionsOf (int, US-04-03-api AC-2, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(options: Partial<Parameters<typeof insertGoal>[0]> = {}) {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const id = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      createdAt: CREATED,
      ...options,
    });
    return { ...user, projectId, id };
  }

  /** Whether another session can take the Goal row for update right now. */
  async function lockedAgainstUpdate(id: string): Promise<boolean> {
    const other = await db().connect();
    try {
      await other.query('BEGIN');
      await other.query(
        'SELECT 1 FROM app.goals WHERE id = $1 FOR UPDATE NOWAIT',
        [id],
      );
      return false;
    } catch (error) {
      if ((error as { code?: string }).code === LOCK_NOT_AVAILABLE) return true;
      throw error;
    } finally {
      await other.query('ROLLBACK');
      other.release();
    }
  }

  it.each([
    ['an Active Goal', {}, { status: 'active', archived: false }],
    [
      'a Completed Goal',
      { status: 'completed' as const, progress: 100 },
      { status: 'completed', archived: false },
    ],
    [
      'an archived Goal',
      { archived: true },
      { status: 'active', archived: true },
    ],
    [
      'an archived Completed Goal',
      { archived: true, status: 'completed' as const, progress: 100 },
      { status: 'completed', archived: true },
    ],
  ])(
    'findForShare answers status, archived flag and created_at of %s (AC-5)',
    async (_label, options, expected) => {
      const seeded = await seed(options);

      const view = await app.unitOfWork.run((tx) =>
        app.goals.findForShare(seeded.id, tx),
      );

      expect(view).toEqual({ ...expected, createdAt: CREATED });
    },
  );

  it('findForShare answers null for an unknown Goal (AC-5)', async () => {
    await expect(
      app.unitOfWork.run((tx) => app.goals.findForShare(UNKNOWN_ID, tx)),
    ).resolves.toBeNull();
  });

  it('findForShare holds the row until the transaction ends (AC-5)', async () => {
    const seeded = await seed();
    let heldInside = false;

    await app.unitOfWork.run(async (tx) => {
      await app.goals.findForShare(seeded.id, tx);
      heldInside = await lockedAgainstUpdate(seeded.id);
    });

    expect(
      heldInside,
      'a second session must not take the row for update',
    ).toBe(true);
    expect(await lockedAgainstUpdate(seeded.id)).toBe(false);
  });

  it('findForShare does not block another share lock (AC-5)', async () => {
    const seeded = await seed();

    await app.unitOfWork.run(async (tx) => {
      await app.goals.findForShare(seeded.id, tx);
      const other = await db().connect();
      try {
        await other.query('BEGIN');
        await expect(
          other.query(
            'SELECT 1 FROM app.goals WHERE id = $1 FOR SHARE NOWAIT',
            [seeded.id],
          ),
        ).resolves.toBeDefined();
      } finally {
        await other.query('ROLLBACK');
        other.release();
      }
    });
  });

  it('transitionsOf answers [] for a Goal without history and for an unknown one (AC-2)', async () => {
    const seeded = await seed();

    await expect(
      app.unitOfWork.run((tx) => app.goals.transitionsOf(seeded.id, tx)),
    ).resolves.toEqual([]);
    await expect(
      app.unitOfWork.run((tx) => app.goals.transitionsOf(UNKNOWN_ID, tx)),
    ).resolves.toEqual([]);
  });

  it('transitionsOf answers kind and instant, oldest occurred_at first, whatever the write order (AC-2)', async () => {
    const seeded = await seed();
    const write = (
      kind: 'completed' | 'reopened' | 'archived' | 'restored',
      iso: string,
    ) =>
      insertGoalTransition({
        goalId: seeded.id,
        workspaceId: seeded.workspaceId,
        kind,
        occurredAt: new Date(iso),
      });
    await write('restored', '2026-03-05T00:00:00.500Z');
    await write('archived', '2026-03-03T00:00:00.000Z');
    await write('reopened', '2026-03-04T00:00:00.000Z');

    const rows = await app.unitOfWork.run((tx) =>
      app.goals.transitionsOf(seeded.id, tx),
    );

    expect(rows).toEqual([
      { kind: 'archived', occurredAt: new Date('2026-03-03T00:00:00.000Z') },
      { kind: 'reopened', occurredAt: new Date('2026-03-04T00:00:00.000Z') },
      { kind: 'restored', occurredAt: new Date('2026-03-05T00:00:00.500Z') },
    ]);
  });

  it('transitionsOf keeps the write order of rows with one occurred_at (AC-2)', async () => {
    const seeded = await seed();
    const kinds = [
      'restored',
      'archived',
      'reopened',
      'completed',
      'archived',
      'restored',
    ] as const;
    for (const kind of kinds) {
      await insertGoalTransition({
        goalId: seeded.id,
        workspaceId: seeded.workspaceId,
        kind,
        occurredAt: new Date('2026-03-05T00:00:00.000Z'),
      });
    }

    const rows = await app.unitOfWork.run((tx) =>
      app.goals.transitionsOf(seeded.id, tx),
    );

    expect(rows.map((row) => row.kind)).toEqual([...kinds]);
  });

  it('transitionsOf answers the history of that Goal only (AC-2)', async () => {
    const seeded = await seed();
    const otherId = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Swim',
      nameKey: 'swim',
      priority: 2,
    });
    await insertGoalTransition({
      goalId: otherId,
      workspaceId: seeded.workspaceId,
      kind: 'archived',
      occurredAt: new Date('2026-03-03T00:00:00.000Z'),
    });
    await insertGoalTransition({
      goalId: seeded.id,
      workspaceId: seeded.workspaceId,
      kind: 'completed',
      occurredAt: new Date('2026-03-04T00:00:00.000Z'),
    });

    const rows = await app.unitOfWork.run((tx) =>
      app.goals.transitionsOf(seeded.id, tx),
    );

    expect(rows.map((row) => row.kind)).toEqual(['completed']);
  });
});

describe('PrismaGoalRepository.idsOfProject / summariesOf (int, US-04-05-api AC-2, AC-3, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function workspaceWithProject(name = 'Health') {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
    });
    return { ...user, projectId };
  }

  const goalIn = (
    owner: { workspaceId: string; projectId: string },
    name: string,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId: owner.workspaceId,
      projectId: owner.projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
      ...options,
    });

  const idsOf = (projectId: string, workspaceId: string) =>
    app.unitOfWork.run((tx) =>
      app.goals.idsOfProject(projectId, workspaceId, tx),
    );

  const summaries = (goalIds: string[], workspaceId: string) =>
    app.unitOfWork.run((tx) => app.goals.summariesOf(goalIds, workspaceId, tx));

  it('idsOfProject answers every Goal of the Project: Active, Completed and archived (AC-3)', async () => {
    const owner = await workspaceWithProject();
    const active = await goalIn(owner, 'Run');
    const completed = await goalIn(owner, 'Swim', {
      status: 'completed',
      progress: 100,
    });
    const archived = await goalIn(owner, 'Walk', { archived: true });
    const otherProject = await insertProject({
      workspaceId: owner.workspaceId,
      name: 'Mind',
      nameKey: 'mind',
      priority: 2,
    });
    await goalIn({ ...owner, projectId: otherProject }, 'Read');

    const ids = await idsOf(owner.projectId, owner.workspaceId);

    expect([...ids].sort()).toEqual([active, completed, archived].sort());
  });

  it('idsOfProject answers [] for an unknown Project and for a Project of another Workspace (AC-5)', async () => {
    const owner = await workspaceWithProject();
    await goalIn(owner, 'Run');
    const other = await workspaceWithProject('Career');

    await expect(idsOf(UNKNOWN_ID, owner.workspaceId)).resolves.toEqual([]);
    await expect(idsOf(owner.projectId, other.workspaceId)).resolves.toEqual(
      [],
    );
  });

  it('summariesOf answers name, archived and completed flags and projectId of each Goal, and nothing from app.projects (AC-2, AC-5)', async () => {
    const owner = await workspaceWithProject();
    const run = await goalIn(owner, 'Run');
    const walk = await goalIn(owner, 'Walk', { archived: true });
    const swim = await goalIn(owner, 'Swim', {
      status: 'completed',
      progress: 100,
    });
    const read = await goalIn(owner, 'Read', {
      status: 'completed',
      progress: 100,
      archived: true,
    });

    const rows = await summaries([run, walk, swim, read], owner.workspaceId);

    expect([...rows].sort((a, b) => a.name.localeCompare(b.name))).toEqual([
      {
        id: read,
        name: 'Read',
        archived: true,
        completed: true,
        projectId: owner.projectId,
      },
      {
        id: run,
        name: 'Run',
        archived: false,
        completed: false,
        projectId: owner.projectId,
      },
      {
        id: swim,
        name: 'Swim',
        archived: false,
        completed: true,
        projectId: owner.projectId,
      },
      {
        id: walk,
        name: 'Walk',
        archived: true,
        completed: false,
        projectId: owner.projectId,
      },
    ]);
  });

  it('summariesOf leaves out a Goal of another Workspace and an unknown ID (AC-5)', async () => {
    const owner = await workspaceWithProject();
    const mine = await goalIn(owner, 'Run');
    const other = await workspaceWithProject('Career');
    const foreign = await goalIn(other, 'Learn');

    const rows = await summaries(
      [mine, foreign, UNKNOWN_ID],
      owner.workspaceId,
    );

    expect(rows.map((row) => row.id)).toEqual([mine]);
  });

  it('summariesOf takes no row lock (AC-2)', async () => {
    const owner = await workspaceWithProject();
    const run = await goalIn(owner, 'Run');
    let lockedInside = true;

    await app.unitOfWork.run(async (tx) => {
      await app.goals.summariesOf([run], owner.workspaceId, tx);
      const other = await db().connect();
      try {
        await other.query('BEGIN');
        await other.query(
          'SELECT 1 FROM app.goals WHERE id = $1 FOR UPDATE NOWAIT',
          [run],
        );
        lockedInside = false;
      } catch (error) {
        lockedInside = (error as { code?: string }).code === LOCK_NOT_AVAILABLE;
      } finally {
        await other.query('ROLLBACK');
        other.release();
      }
    });

    expect(lockedInside).toBe(false);
  });
});

describe('PrismaGoalRepository.latestCompletionsOf (int, US-06-20-api AC-2, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function workspaceWithProject(name = 'Health') {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
    });
    return { ...user, projectId };
  }

  const goalIn = (
    owner: { workspaceId: string; projectId: string },
    name: string,
  ) =>
    insertGoal({
      workspaceId: owner.workspaceId,
      projectId: owner.projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
    });

  const transition = (
    owner: { workspaceId: string },
    goalId: string,
    kind: 'completed' | 'reopened' | 'archived' | 'restored',
    occurredAt: string,
  ) =>
    insertGoalTransition({
      goalId,
      workspaceId: owner.workspaceId,
      kind,
      occurredAt: new Date(occurredAt),
    });

  const latest = (goalIds: string[], workspaceId: string) =>
    app.unitOfWork.run((tx) =>
      app.goals.latestCompletionsOf(goalIds, workspaceId, tx),
    );

  it('answers the latest of several completions of a Goal, whatever the write order (AC-2)', async () => {
    const owner = await workspaceWithProject();
    const run = await goalIn(owner, 'Run');
    await transition(owner, run, 'completed', '2026-03-18T10:00:00.000Z');
    await transition(owner, run, 'reopened', '2026-03-19T10:00:00.000Z');
    await transition(owner, run, 'completed', '2026-03-24T10:00:00.000Z');
    await transition(owner, run, 'completed', '2026-03-10T10:00:00.000Z');

    await expect(latest([run], owner.workspaceId)).resolves.toEqual([
      { goalId: run, completedAt: new Date('2026-03-24T10:00:00.000Z') },
    ]);
  });

  it('ignores reopened, archived and restored transitions (AC-2)', async () => {
    const owner = await workspaceWithProject();
    const run = await goalIn(owner, 'Run');
    await transition(owner, run, 'completed', '2026-03-10T10:00:00.000Z');
    await transition(owner, run, 'reopened', '2026-03-20T10:00:00.000Z');
    await transition(owner, run, 'archived', '2026-03-21T10:00:00.000Z');
    await transition(owner, run, 'restored', '2026-03-22T10:00:00.000Z');

    await expect(latest([run], owner.workspaceId)).resolves.toEqual([
      { goalId: run, completedAt: new Date('2026-03-10T10:00:00.000Z') },
    ]);
  });

  it('answers one entry per Goal with a completion and none for a Goal without one (AC-2)', async () => {
    const owner = await workspaceWithProject();
    const done = await goalIn(owner, 'Done');
    const open = await goalIn(owner, 'Open');
    const onlyReopened = await goalIn(owner, 'Reopened');
    await transition(owner, done, 'completed', '2026-03-18T10:00:00.000Z');
    await transition(
      owner,
      onlyReopened,
      'reopened',
      '2026-03-18T10:00:00.000Z',
    );

    await expect(
      latest([done, open, onlyReopened], owner.workspaceId),
    ).resolves.toEqual([
      { goalId: done, completedAt: new Date('2026-03-18T10:00:00.000Z') },
    ]);
  });

  it('drops a Goal of another Workspace and an unknown ID (AC-5)', async () => {
    const owner = await workspaceWithProject();
    const mine = await goalIn(owner, 'Run');
    const other = await workspaceWithProject('Career');
    const foreign = await goalIn(other, 'Learn');
    await transition(owner, mine, 'completed', '2026-03-18T10:00:00.000Z');
    await transition(other, foreign, 'completed', '2026-03-18T10:00:00.000Z');

    const rows = await latest([mine, foreign, UNKNOWN_ID], owner.workspaceId);

    expect(rows.map((row) => row.goalId)).toEqual([mine]);
  });

  it('answers [] for no Goal ID (AC-5)', async () => {
    const owner = await workspaceWithProject();

    await expect(latest([], owner.workspaceId)).resolves.toEqual([]);
  });

  it('takes no row lock (AC-2)', async () => {
    const owner = await workspaceWithProject();
    const run = await goalIn(owner, 'Run');
    await transition(owner, run, 'completed', '2026-03-18T10:00:00.000Z');
    let lockedInside = true;

    await app.unitOfWork.run(async (tx) => {
      await app.goals.latestCompletionsOf([run], owner.workspaceId, tx);
      const other = await db().connect();
      try {
        await other.query('BEGIN');
        await other.query(
          'SELECT 1 FROM app.goals WHERE id = $1 FOR UPDATE NOWAIT',
          [run],
        );
        lockedInside = false;
      } catch (error) {
        lockedInside = (error as { code?: string }).code === LOCK_NOT_AVAILABLE;
      } finally {
        await other.query('ROLLBACK');
        other.release();
      }
    });

    expect(lockedInside).toBe(false);
  });
});

describe('PrismaGoalRepository.unarchivedOfProject (int, US-06-21-api AC-1, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function workspaceWithProject(name = 'Health') {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
    });
    return { ...user, projectId };
  }

  const goalIn = (
    owner: { workspaceId: string; projectId: string },
    name: string,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId: owner.workspaceId,
      projectId: owner.projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
      ...options,
    });

  const unarchived = (projectId: string, workspaceId: string) =>
    app.unitOfWork.run((tx) =>
      app.goals.unarchivedOfProject(projectId, workspaceId, tx),
    );

  it('answers the Active and Completed Goals, omitting the archived ones, by ID (AC-1)', async () => {
    const owner = await workspaceWithProject();
    const active = await goalIn(owner, 'Run');
    const done = await goalIn(owner, 'Swim', {
      status: 'completed',
      progress: 100,
    });
    await goalIn(owner, 'Old', { archived: true });
    await goalIn(owner, 'Old done', {
      archived: true,
      status: 'completed',
      progress: 100,
    });

    const rows = await unarchived(owner.projectId, owner.workspaceId);

    expect(rows).toEqual(
      [
        { id: active, completed: false },
        { id: done, completed: true },
      ].sort((a, b) => a.id.localeCompare(b.id)),
    );
  });

  it('leaves out the Goals of another Project (AC-1)', async () => {
    const owner = await workspaceWithProject();
    const mine = await goalIn(owner, 'Run');
    const sibling = await insertProject({
      workspaceId: owner.workspaceId,
      name: 'Career',
      nameKey: 'career',
      priority: 2,
    });
    await goalIn({ ...owner, projectId: sibling }, 'Learn');

    const rows = await unarchived(owner.projectId, owner.workspaceId);

    expect(rows).toEqual([{ id: mine, completed: false }]);
  });

  it('answers none for the Workspace that does not own the Project (AC-5)', async () => {
    const owner = await workspaceWithProject();
    await goalIn(owner, 'Run');
    const other = await workspaceWithProject('Career');

    await expect(
      unarchived(owner.projectId, other.workspaceId),
    ).resolves.toEqual([]);
  });

  it('answers none for an unknown Project and for a Project with no Goal (AC-1)', async () => {
    const owner = await workspaceWithProject();

    await expect(unarchived(UNKNOWN_ID, owner.workspaceId)).resolves.toEqual(
      [],
    );
    await expect(
      unarchived(owner.projectId, owner.workspaceId),
    ).resolves.toEqual([]);
  });
});

describe('PrismaGoalRepository.findRefsByIds / findManyForShare (int, US-06-26-api AC-3)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function workspaceWithProject(name = 'Health') {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
    });
    return { ...user, projectId };
  }

  const goalIn = (
    owner: { workspaceId: string; projectId: string },
    name: string,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId: owner.workspaceId,
      projectId: owner.projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
      createdAt: CREATED,
      ...options,
    });

  /** Whether another session cannot take the Goal row for update right now. */
  async function lockedAgainstUpdate(id: string): Promise<boolean> {
    const other = await db().connect();
    try {
      await other.query('BEGIN');
      await other.query(
        'SELECT 1 FROM app.goals WHERE id = $1 FOR UPDATE NOWAIT',
        [id],
      );
      return false;
    } catch (error) {
      if ((error as { code?: string }).code === LOCK_NOT_AVAILABLE) return true;
      throw error;
    } finally {
      await other.query('ROLLBACK');
      other.release();
    }
  }

  const refs = (ids: string[]) =>
    app.unitOfWork.run((tx) => app.goals.findRefsByIds(ids, tx));

  it('findRefsByIds answers the owner Workspace and Project of each Goal, whoever owns it (AC-3)', async () => {
    const mine = await workspaceWithProject();
    const other = await workspaceWithProject('Career');
    const run = await goalIn(mine, 'Run');
    const learn = await goalIn(other, 'Learn');

    const rows = await refs([run, learn]);

    expect([...rows].sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      [
        { id: run, workspaceId: mine.workspaceId, projectId: mine.projectId },
        {
          id: learn,
          workspaceId: other.workspaceId,
          projectId: other.projectId,
        },
      ].sort((a, b) => a.id.localeCompare(b.id)),
    );
  });

  it('findRefsByIds leaves out an unknown ID (AC-3)', async () => {
    const mine = await workspaceWithProject();
    const run = await goalIn(mine, 'Run');

    const rows = await refs([UNKNOWN_ID, run]);

    expect(rows.map((row) => row.id)).toEqual([run]);
  });

  it('findRefsByIds takes no row lock (AC-3)', async () => {
    const mine = await workspaceWithProject();
    const run = await goalIn(mine, 'Run');
    let locked = true;

    await app.unitOfWork.run(async (tx) => {
      await app.goals.findRefsByIds([run], tx);
      locked = await lockedAgainstUpdate(run);
    });

    expect(locked).toBe(false);
  });

  it('findManyForShare answers the Goals ascending by ID, whatever the order asked, with status, archived and created_at (AC-3)', async () => {
    const mine = await workspaceWithProject();
    const ids = [
      await goalIn(mine, 'Run'),
      await goalIn(mine, 'Swim', { status: 'completed', progress: 100 }),
      await goalIn(mine, 'Walk', { archived: true }),
    ];
    const sorted = [...ids].sort();

    const rows = await app.unitOfWork.run((tx) =>
      app.goals.findManyForShare([...sorted].reverse(), tx),
    );

    expect(rows.map((row) => row.id)).toEqual(sorted);
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get(ids[0]!)).toEqual({
      id: ids[0],
      status: 'active',
      archived: false,
      createdAt: CREATED,
    });
    expect(byId.get(ids[1]!)).toMatchObject({ status: 'completed' });
    expect(byId.get(ids[2]!)).toMatchObject({ archived: true });
  });

  it('findManyForShare leaves out an unknown ID (AC-3)', async () => {
    const mine = await workspaceWithProject();
    const run = await goalIn(mine, 'Run');

    const rows = await app.unitOfWork.run((tx) =>
      app.goals.findManyForShare([UNKNOWN_ID, run], tx),
    );

    expect(rows.map((row) => row.id)).toEqual([run]);
  });

  it('findManyForShare holds every row until the transaction ends (AC-3)', async () => {
    const mine = await workspaceWithProject();
    const ids = [await goalIn(mine, 'Run'), await goalIn(mine, 'Swim')];
    const heldInside: boolean[] = [];

    await app.unitOfWork.run(async (tx) => {
      await app.goals.findManyForShare(ids, tx);
      for (const id of ids) heldInside.push(await lockedAgainstUpdate(id));
    });

    expect(heldInside).toEqual([true, true]);
    expect(await lockedAgainstUpdate(ids[0]!)).toBe(false);
  });
});
