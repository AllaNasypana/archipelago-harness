import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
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
  createUserWithWorkspace,
  insertProject,
  projectRowOf,
} from '../../../../test/support/project-fixtures.js';

const AT = new Date('2026-03-04T05:06:07.123Z');
const LATER = new Date('2026-03-05T05:06:07.123Z');
const LATEST = new Date('2026-03-06T05:06:07.123Z');

describe('PrismaGoalRepository.archive / restore (int, US-03-07-api)', () => {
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
      description: 'Old',
      deadline: '2026-06-15',
      ...options,
    });
    return { ...user, projectId, id };
  }

  const archive = (id: string, at = AT) =>
    app.unitOfWork.run((tx) => app.goals.archive(id, at, tx));
  const restore = (id: string, at = AT) =>
    app.unitOfWork.run((tx) => app.goals.restore(id, at, tx));

  it.each([
    ['Active', { status: 'active' as const, progress: 40 }],
    ['Completed', { status: 'completed' as const, progress: 100 }],
  ])(
    'archive of an %s Goal sets archived_at to the instant, version + 1, one archived history row at that instant, and changes nothing else (AC-1)',
    async (_label, state) => {
      const seeded = await seed(state);
      const sibling = await insertGoal({
        workspaceId: seeded.workspaceId,
        projectId: seeded.projectId,
        name: 'Swim',
        nameKey: 'swim',
        priority: 3,
      });
      const [before] = await goalRowsOf(seeded.projectId).then((rows) =>
        rows.filter((row) => row.id === seeded.id),
      );
      const siblingBefore = (await goalRowsOf(seeded.projectId)).find(
        (row) => row.id === sibling,
      );
      const projectBefore = await projectRowOf(seeded.projectId);

      const view = await archive(seeded.id);

      expect(view).toMatchObject({
        id: seeded.id,
        archived: true,
        status: state.status,
        progress: state.progress,
        deadline: '2026-06-15',
        name: 'Run',
        version: before!.version + 1,
      });
      const rows = await goalRowsOf(seeded.projectId);
      const after = rows.find((row) => row.id === seeded.id)!;
      expect(after.archived_at).toEqual(AT);
      expect(after).toMatchObject({
        status: state.status,
        progress: state.progress,
        deadline: '2026-06-15',
        name: 'Run',
        description: 'Old',
        version: before!.version + 1,
      });
      expect(rows.find((row) => row.id === sibling)).toEqual(siblingBefore);
      expect(await projectRowOf(seeded.projectId)).toEqual(projectBefore);
      expect(await goalTransitionsOf(seeded.id)).toEqual([
        { kind: 'archived', occurred_at: AT, workspace_id: seeded.workspaceId },
      ]);
    },
  );

  it('restore clears archived_at, keeps status and progress, version + 1, one restored history row at the instant (AC-2)', async () => {
    const seeded = await seed({
      archived: true,
      status: 'completed',
      progress: 100,
    });

    const view = await restore(seeded.id);

    expect(view).toMatchObject({
      archived: false,
      status: 'completed',
      progress: 100,
      version: 2,
    });
    const [after] = await goalRowsOf(seeded.projectId);
    expect(after).toMatchObject({
      archived_at: null,
      status: 'completed',
      progress: 100,
      version: 2,
    });
    expect(await goalTransitionsOf(seeded.id)).toEqual([
      { kind: 'restored', occurred_at: AT, workspace_id: seeded.workspaceId },
    ]);
  });

  it.each([
    ['archive', false, archive],
    ['restore', true, restore],
  ] as const)(
    '%s: the first call writes, the repeat on the Goal now at the target answers null and adds no row and no version (AC-4)',
    async (_kind, archived, run) => {
      const seeded = await seed({ archived });
      const [before] = await goalRowsOf(seeded.projectId);

      const result = await run(seeded.id);
      const [afterFirst] = await goalRowsOf(seeded.projectId);
      const again = await run(seeded.id);

      expect(result).not.toBeNull();
      expect(again).toBeNull();
      expect((await goalRowsOf(seeded.projectId))[0]).toEqual(afterFirst);
      expect(afterFirst!.version).toBe(before!.version + 1);
      expect(await goalTransitionsOf(seeded.id)).toHaveLength(1);
    },
  );

  it('answers null for an unknown Goal and writes nothing (AC-4)', async () => {
    await expect(
      archive('0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11'),
    ).resolves.toBeNull();
  });

  it('keeps one row per effective transition, oldest first: archive, restore, archive (AC-1, AC-2)', async () => {
    const seeded = await seed();

    await archive(seeded.id, AT);
    await restore(seeded.id, LATER);
    await archive(seeded.id, LATEST);

    expect(
      (await goalTransitionsOf(seeded.id)).map((row) => [
        row.kind,
        row.occurred_at,
      ]),
    ).toEqual([
      ['archived', AT],
      ['restored', LATER],
      ['archived', LATEST],
    ]);
    expect((await goalRowsOf(seeded.projectId))[0]!.version).toBe(4);
  });

  it('rolls the history row back with the Goal when the transaction fails (AC-1)', async () => {
    const seeded = await seed();

    await expect(
      app.unitOfWork.run(async (tx) => {
        await app.goals.archive(seeded.id, AT, tx);
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
      archived_at: null,
      version: 1,
    });
    expect(await goalTransitionsOf(seeded.id)).toEqual([]);
  });

  it('refuses a history row whose workspace_id differs from the Goal workspace (composite FK, ADR-011)', async () => {
    const seeded = await seed();
    const other = await createUserWithWorkspace();

    await expect(
      db().query(
        `INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)
         VALUES ($1, $2, 'archived', now())`,
        [other.workspaceId, seeded.id],
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it('restore of a Goal archived with its Project clears the mark too, so the CHECK holds (US-06-22-api AC-2, C1)', async () => {
    expect(
      await archivedWithProjectColumnExists(),
      'the migration adds goals.archived_with_project',
    ).toBe(true);
    const seeded = await seed({ archived: true, archivedWithProject: true });

    await restore(seeded.id);

    expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
      archived_at: null,
      archived_with_project: false,
      version: 2,
    });
  });
});
