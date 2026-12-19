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
import { randomUUID } from 'node:crypto';
import { GoalNameTakenError } from '../domain/errors.js';
import type { NewGoal } from '../application/goal-repository.js';

describe('PrismaGoalRepository.create (int, US-03-01-api)', () => {
  let app: GoalsTestApp;
  const originalTz = process.env.TZ;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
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
    return { ...user, projectId };
  }

  const goalOf = (
    seeded: { workspaceId: string; projectId: string },
    overrides: Partial<NewGoal> = {},
  ): NewGoal => ({
    workspaceId: seeded.workspaceId,
    projectId: seeded.projectId,
    name: 'Run',
    nameKey: 'run',
    description: null,
    priority: 'P2',
    deadline: null,
    ...overrides,
  });

  const create = (goal: NewGoal) =>
    app.unitOfWork.run((tx) => app.goals.create(goal, tx));

  it('inserts an Active, unarchived Goal at progress 0 and version 1 and returns the view (AC-1)', async () => {
    const seeded = await seed();

    const view = await create(
      goalOf(seeded, { description: 'Notes', priority: 'P3' }),
    );

    expect(view).toEqual({
      id: expect.any(String),
      projectId: seeded.projectId,
      name: 'Run',
      description: 'Notes',
      priority: 'P3',
      status: 'active',
      archived: false,
      archivedWithProject: false,
      progress: 0,
      deadline: null,
      version: 1,
      createdAt: expect.any(Date),
    });
    const rows = await goalRowsOf(seeded.projectId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: view.id,
      workspace_id: seeded.workspaceId,
      project_id: seeded.projectId,
      name: 'Run',
      name_key: 'run',
      priority: 3,
      status: 'active',
      archived_at: null,
      progress: 0,
      version: 1,
    });
    expect(rows[0]!.created_at).toBeInstanceOf(Date);
    expect(rows[0]!.updated_at).toBeInstanceOf(Date);
  });

  it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'round-trips the Deadline as a string under TZ %s (AC-1, ADR-006)',
    async (zone) => {
      process.env.TZ = zone;
      const seeded = await seed();
      const deadlines = ['0001-01-01', '9999-12-31', '2028-02-29', null];

      for (const [index, deadline] of deadlines.entries()) {
        const view = await create(
          goalOf(seeded, {
            name: `Goal ${index}`,
            nameKey: `goal ${index}`,
            deadline,
          }),
        );
        expect(view.deadline).toBe(deadline);
      }

      const rows = await goalRowsOf(seeded.projectId);
      expect(rows.map((row) => row.deadline)).toEqual(deadlines);
    },
  );

  it('rejects a taken (projectId, nameKey) with GoalNameTakenError and writes no second row (AC-3)', async () => {
    const seeded = await seed();
    await create(goalOf(seeded));

    await expect(
      create(goalOf(seeded, { name: 'RUN' })),
    ).rejects.toBeInstanceOf(GoalNameTakenError);

    expect(await goalRowsOf(seeded.projectId)).toHaveLength(1);
  });

  it('rethrows another raw-insert violation (a CHECK) instead of mapping it (AC-3)', async () => {
    const seeded = await seed();

    const error: unknown = await create(
      goalOf(seeded, { priority: 'P4' as never }),
    ).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(GoalNameTakenError);
    expect((error as Error).message).toMatch(/23514|goals_priority_check/);
    expect(await goalRowsOf(seeded.projectId)).toEqual([]);
  });
});

describe('PrismaGoalRepository.findById (int, US-03-02-api)', () => {
  let app: GoalsTestApp;
  const originalTz = process.env.TZ;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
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
    return { ...user, projectId };
  }

  const find = (id: string) =>
    app.unitOfWork.run((tx) => app.goals.findById(id, tx));

  it('answers the owner Workspace and the stored view of the Goal (AC-1)', async () => {
    const seeded = await seed();
    const id = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      description: 'Notes',
      deadline: '2026-06-15',
    });

    await expect(find(id)).resolves.toEqual({
      workspaceId: seeded.workspaceId,
      goal: {
        id,
        projectId: seeded.projectId,
        name: 'Run',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        archived: false,
        archivedWithProject: false,
        progress: 0,
        deadline: '2026-06-15',
        version: 1,
        createdAt: expect.any(Date),
      },
    });
  });

  it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'keeps the Deadline a string under TZ %s (AC-1, ADR-006)',
    async (zone) => {
      process.env.TZ = zone;
      const seeded = await seed();
      const deadlines = ['0001-01-01', '9999-12-31', '2028-02-29', null];

      for (const [index, deadline] of deadlines.entries()) {
        const id = await insertGoal({
          workspaceId: seeded.workspaceId,
          projectId: seeded.projectId,
          name: `Goal ${index}`,
          nameKey: `goal ${index}`,
          priority: 1,
          deadline,
        });
        expect((await find(id))!.goal.deadline).toBe(deadline);
      }
    },
  );

  it('reports the archive flag from archived_at and status and progress as stored (AC-3)', async () => {
    const seeded = await seed();
    const archived = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Old',
      nameKey: 'old',
      priority: 1,
      archived: true,
    });
    const completed = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Done',
      nameKey: 'done',
      priority: 1,
      status: 'completed',
      progress: 100,
    });
    const full = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Full',
      nameKey: 'full',
      priority: 1,
      progress: 100,
    });

    expect((await find(archived))!.goal).toMatchObject({
      archived: true,
      status: 'active',
    });
    expect((await find(completed))!.goal).toMatchObject({
      archived: false,
      status: 'completed',
      progress: 100,
    });
    expect((await find(full))!.goal).toMatchObject({
      archived: false,
      status: 'active',
      progress: 100,
    });
  });

  it('answers null for an unknown ID (AC-4)', async () => {
    await expect(find(randomUUID())).resolves.toBeNull();
  });
});
