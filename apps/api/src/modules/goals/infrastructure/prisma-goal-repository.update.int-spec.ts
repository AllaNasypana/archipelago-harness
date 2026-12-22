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
import type { UpdateGoalFields } from '../application/goal-repository.js';
import { GoalNameTakenError } from '../domain/errors.js';

describe('PrismaGoalRepository.update (int, US-03-06-api)', () => {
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

  const fieldsOf = (
    id: string,
    overrides: Partial<UpdateGoalFields> = {},
  ): UpdateGoalFields => ({
    id,
    version: 1,
    name: 'Jog',
    nameKey: 'jog',
    description: 'New',
    priority: 'P3',
    deadline: '2027-01-31',
    ...overrides,
  });

  const update = (fields: UpdateGoalFields) =>
    app.unitOfWork.run((tx) => app.goals.update(fields, tx));

  it('writes the four fields, name_key and version + 1, and returns the view (AC-1)', async () => {
    const seeded = await seed();

    const view = await update(fieldsOf(seeded.id));

    expect(view).toEqual({
      id: seeded.id,
      projectId: seeded.projectId,
      name: 'Jog',
      description: 'New',
      priority: 'P3',
      status: 'active',
      archived: false,
      archivedWithProject: false,
      progress: 0,
      deadline: '2027-01-31',
      version: 2,
      createdAt: expect.any(Date),
    });
    const [row] = await goalRowsOf(seeded.projectId);
    expect(row).toMatchObject({
      name: 'Jog',
      name_key: 'jog',
      description: 'New',
      priority: 3,
      deadline: '2027-01-31',
      version: 2,
    });
  });

  it('moves updated_at and keeps created_at (AC-1)', async () => {
    const seeded = await seed();
    const [before] = await goalRowsOf(seeded.projectId);

    await update(fieldsOf(seeded.id));

    const [after] = await goalRowsOf(seeded.projectId);
    expect(after!.updated_at.getTime()).toBeGreaterThan(
      before!.updated_at.getTime(),
    );
    expect(after!.created_at).toEqual(before!.created_at);
  });

  it('increments the version for unchanged values (AC-1, ADR-012)', async () => {
    const seeded = await seed();

    const view = await update(
      fieldsOf(seeded.id, {
        name: 'Run',
        nameKey: 'run',
        description: 'Old',
        priority: 'P2',
        deadline: '2026-06-15',
      }),
    );

    expect(view).toMatchObject({ name: 'Run', version: 2 });
  });

  it('keeps project, status, progress, archive flag and createdAt of an Active and of a Completed Goal (AC-1)', async () => {
    const active = await seed({ progress: 40 });
    const completed = await seed({ progress: 100, status: 'completed' });

    for (const seeded of [active, completed]) {
      const [before] = await goalRowsOf(seeded.projectId);
      await update(fieldsOf(seeded.id));
      const [after] = await goalRowsOf(seeded.projectId);

      expect(after).toMatchObject({
        workspace_id: before!.workspace_id,
        project_id: before!.project_id,
        status: before!.status,
        progress: before!.progress,
        archived_at: null,
      });
    }
  });

  it('clears Description and Deadline to NULL (AC-1)', async () => {
    const seeded = await seed();

    const view = await update(
      fieldsOf(seeded.id, { description: null, deadline: null }),
    );

    expect(view).toMatchObject({ description: null, deadline: null });
    const [row] = await goalRowsOf(seeded.projectId);
    expect(row).toMatchObject({ description: null, deadline: null });
  });

  it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'round-trips the Deadline as a string under TZ %s (ADR-006)',
    async (zone) => {
      const original = process.env.TZ;
      process.env.TZ = zone;
      try {
        const seeded = await seed();

        for (const deadline of ['0001-01-01', '9999-12-31', '2028-02-29']) {
          const view = await update(
            fieldsOf(seeded.id, {
              deadline,
              version: (await goalRowsOf(seeded.projectId))[0]!.version,
            }),
          );
          expect(view!.deadline).toBe(deadline);
        }
      } finally {
        if (original === undefined) delete process.env.TZ;
        else process.env.TZ = original;
      }
    },
  );

  it('allows a change of case and apostrophe of the Goal own Name (AC-3)', async () => {
    const seeded = await seed({ name: 'Здоров’я', nameKey: "здоров'я" });

    const view = await update(
      fieldsOf(seeded.id, { name: "ЗДОРОВ'Я", nameKey: "здоров'я" }),
    );

    expect(view).toMatchObject({ name: "ЗДОРОВ'Я", version: 2 });
  });

  it('rejects a Name key taken in the same Project with GoalNameTakenError and changes nothing (AC-3)', async () => {
    const seeded = await seed();
    await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Jog',
      nameKey: 'jog',
      priority: 1,
    });
    const before = await goalRowsOf(seeded.projectId);

    await expect(update(fieldsOf(seeded.id))).rejects.toBeInstanceOf(
      GoalNameTakenError,
    );

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
  });

  it('reserves the Name of an archived Goal in the same Project (AC-3, BR-008)', async () => {
    const seeded = await seed();
    await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Jog',
      nameKey: 'jog',
      priority: 1,
      archived: true,
    });

    await expect(update(fieldsOf(seeded.id))).rejects.toBeInstanceOf(
      GoalNameTakenError,
    );
  });

  it('allows the same Name in another Project (AC-3)', async () => {
    const seeded = await seed();
    const otherProject = await insertProject({
      workspaceId: seeded.workspaceId,
      name: 'Work',
      nameKey: 'work',
      priority: 1,
    });
    await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: otherProject,
      name: 'Jog',
      nameKey: 'jog',
      priority: 1,
    });

    await expect(update(fieldsOf(seeded.id))).resolves.toMatchObject({
      name: 'Jog',
      version: 2,
    });
  });

  it('answers null and writes nothing for an older version, and a stale write beats no name check (AC-7, R6)', async () => {
    const seeded = await seed();
    await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Jog',
      nameKey: 'jog',
      priority: 1,
    });
    const before = await goalRowsOf(seeded.projectId);

    await expect(
      update(fieldsOf(seeded.id, { version: 7 })),
    ).resolves.toBeNull();

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
  });

  it('answers null and writes nothing for an archived Goal (AC-4)', async () => {
    const seeded = await seed({ archived: true });
    const before = await goalRowsOf(seeded.projectId);

    await expect(update(fieldsOf(seeded.id))).resolves.toBeNull();

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
  });

  it('rethrows another violation (a CHECK) instead of mapping it (AC-3)', async () => {
    const seeded = await seed();

    const error: unknown = await update(
      fieldsOf(seeded.id, { priority: 'P4' as never }),
    ).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(GoalNameTakenError);
    expect((error as Error).message).toMatch(/23514|goals_priority_check/);
  });
});
