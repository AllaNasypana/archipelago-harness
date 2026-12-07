import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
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

describe('PrismaGoalRepository.complete / reopen (int, US-03-08-api)', () => {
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

  const complete = (id: string, at = AT) =>
    app.unitOfWork.run((tx) => app.goals.complete(id, at, tx));
  const reopen = (id: string, at = AT) =>
    app.unitOfWork.run((tx) => app.goals.reopen(id, at, tx));

  it('complete of an Active Goal at 100 sets status completed, version + 1, one completed history row at the instant, and changes nothing else (AC-1)', async () => {
    const seeded = await seed({ progress: 100 });
    const sibling = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Swim',
      nameKey: 'swim',
      priority: 3,
    });
    const siblingBefore = (await goalRowsOf(seeded.projectId)).find(
      (row) => row.id === sibling,
    );
    const projectBefore = await projectRowOf(seeded.projectId);

    const view = await complete(seeded.id);

    expect(view).toMatchObject({
      id: seeded.id,
      status: 'completed',
      progress: 100,
      archived: false,
      name: 'Run',
      deadline: '2026-06-15',
      version: 2,
    });
    const rows = await goalRowsOf(seeded.projectId);
    expect(rows.find((row) => row.id === seeded.id)).toMatchObject({
      status: 'completed',
      progress: 100,
      archived_at: null,
      description: 'Old',
      version: 2,
    });
    expect(rows.find((row) => row.id === sibling)).toEqual(siblingBefore);
    expect(await projectRowOf(seeded.projectId)).toEqual(projectBefore);
    expect(await goalTransitionsOf(seeded.id)).toEqual([
      { kind: 'completed', occurred_at: AT, workspace_id: seeded.workspaceId },
    ]);
  });

  it.each([
    ['progress 99', { progress: 99 }],
    ['an archived Goal', { progress: 100, archived: true }],
    ['an already Completed Goal', { progress: 100, status: 'completed' }],
  ] as const)(
    'complete answers null for %s: no write, no version, no history row (AC-5)',
    async (_label, state) => {
      const seeded = await seed(state);
      const [before] = await goalRowsOf(seeded.projectId);

      await expect(complete(seeded.id)).resolves.toBeNull();

      expect((await goalRowsOf(seeded.projectId))[0]).toEqual(before);
      expect(await goalTransitionsOf(seeded.id)).toEqual([]);
    },
  );

  it.each([100, 60])(
    'reopen of a Completed Goal at progress %i sets status active, keeps progress, version + 1, one reopened history row at the instant (AC-3)',
    async (progress) => {
      const seeded = await seed({ status: 'completed', progress });

      const view = await reopen(seeded.id);

      expect(view).toMatchObject({
        status: 'active',
        progress,
        archived: false,
        version: 2,
      });
      expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
        status: 'active',
        progress,
        archived_at: null,
        version: 2,
      });
      expect(await goalTransitionsOf(seeded.id)).toEqual([
        {
          kind: 'reopened',
          occurred_at: AT,
          workspace_id: seeded.workspaceId,
        },
      ]);
    },
  );

  it.each([
    ['an Active Goal', { status: 'active', progress: 100 }],
    ['an archived Completed Goal', { status: 'completed', archived: true }],
  ] as const)(
    'reopen answers null for %s: no write, no version, no history row (AC-5)',
    async (_label, state) => {
      const seeded = await seed(state);
      const [before] = await goalRowsOf(seeded.projectId);

      await expect(reopen(seeded.id)).resolves.toBeNull();

      expect((await goalRowsOf(seeded.projectId))[0]).toEqual(before);
      expect(await goalTransitionsOf(seeded.id)).toEqual([]);
    },
  );

  it.each([
    ['complete', 'active', complete],
    ['reopen', 'completed', reopen],
  ] as const)(
    '%s: the first call writes, the repeat on the Goal now at the target answers null and adds no row and no version (AC-5)',
    async (_kind, status, run) => {
      const seeded = await seed({ status, progress: 100 });

      const first = await run(seeded.id);
      const [afterFirst] = await goalRowsOf(seeded.projectId);
      const again = await run(seeded.id);

      expect(first).not.toBeNull();
      expect(again).toBeNull();
      expect((await goalRowsOf(seeded.projectId))[0]).toEqual(afterFirst);
      expect(afterFirst!.version).toBe(2);
      expect(await goalTransitionsOf(seeded.id)).toHaveLength(1);
    },
  );

  it('answers null for an unknown Goal and writes nothing (AC-5)', async () => {
    const unknown = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

    await expect(complete(unknown)).resolves.toBeNull();
    await expect(reopen(unknown)).resolves.toBeNull();
  });

  it('keeps one row per effective transition, oldest first: complete, reopen, complete (AC-1, AC-3)', async () => {
    const seeded = await seed({ progress: 100 });

    await complete(seeded.id, AT);
    await reopen(seeded.id, LATER);
    await complete(seeded.id, LATEST);

    expect(
      (await goalTransitionsOf(seeded.id)).map((row) => [
        row.kind,
        row.occurred_at,
      ]),
    ).toEqual([
      ['completed', AT],
      ['reopened', LATER],
      ['completed', LATEST],
    ]);
    expect((await goalRowsOf(seeded.projectId))[0]!.version).toBe(4);
  });

  it('rolls the history row back with the Goal when the transaction fails (AC-1)', async () => {
    const seeded = await seed({ progress: 100 });

    await expect(
      app.unitOfWork.run(async (tx) => {
        await app.goals.complete(seeded.id, AT, tx);
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
      status: 'active',
      version: 1,
    });
    expect(await goalTransitionsOf(seeded.id)).toEqual([]);
  });
});
