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
