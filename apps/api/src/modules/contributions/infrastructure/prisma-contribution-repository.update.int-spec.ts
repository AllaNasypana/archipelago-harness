import { randomUUID } from 'node:crypto';
import {
  contributionRowsOf,
  insertContribution,
} from '../../../../test/support/contribution-fixtures.js';
import {
  compileContributionsTestModule,
  type ContributionsTestApp,
} from '../../../../test/support/contributions-test-module.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import type { UpdatedContribution } from '../application/contribution-repository.js';

describe('PrismaContributionRepository.findById and update (int, US-04-07-api AC-1, AC-4, AC-5)', () => {
  let app: ContributionsTestApp;
  const originalTz = process.env.TZ;

  beforeEach(async () => {
    app = await compileContributionsTestModule();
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
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
    });
    const id = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: '2026-03-09',
      durationMinutes: 15,
      note: 'First',
    });
    return { ...user, projectId, goalId, id };
  }

  const inputOf = (
    seeded: { id: string; workspaceId: string },
    overrides: Partial<UpdatedContribution> = {},
  ): UpdatedContribution => ({
    id: seeded.id,
    workspaceId: seeded.workspaceId,
    version: 1,
    expectedDate: '2026-03-09',
    date: '2026-03-11',
    durationMinutes: 90,
    note: 'Edited',
    ...overrides,
  });

  const update = (input: UpdatedContribution) =>
    app.unitOfWork.run((tx) => app.contributions.update(input, tx));

  const stampsOf = async (id: string) =>
    (
      await db().query<{ updated_at: Date; created_at: Date }>(
        'SELECT updated_at, created_at FROM app.contributions WHERE id = $1',
        [id],
      )
    ).rows[0]!;

  it('writes the new values, answers the row with version + 1 and the date as YYYY-MM-DD, and leaves goal_id and request_id alone (AC-1)', async () => {
    const seeded = await seed();
    const [before] = await contributionRowsOf(seeded.workspaceId);

    const stored = await update(inputOf(seeded));

    expect(stored).toEqual({
      id: seeded.id,
      goalId: seeded.goalId,
      date: '2026-03-11',
      durationMinutes: 90,
      note: 'Edited',
      version: 2,
    });
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([
      {
        ...before,
        date: '2026-03-11',
        duration_minutes: 90,
        note: 'Edited',
        version: 2,
      },
    ]);
  });

  it('moves updated_at forward and keeps created_at (AC-1)', async () => {
    const seeded = await seed();
    await db().query(
      "UPDATE app.contributions SET updated_at = now() - interval '1 hour' WHERE id = $1",
      [seeded.id],
    );
    const before = await stampsOf(seeded.id);

    await update(inputOf(seeded));

    const after = await stampsOf(seeded.id);
    expect(after.updated_at.getTime()).toBeGreaterThan(
      before.updated_at.getTime(),
    );
    expect(after.created_at).toEqual(before.created_at);
  });

  it('writes a null note (AC-1, D-04-22)', async () => {
    const seeded = await seed();

    const stored = await update(inputOf(seeded, { note: null }));

    expect(stored!.note).toBeNull();
    expect((await contributionRowsOf(seeded.workspaceId))[0]!.note).toBeNull();
  });

  it.each(['Pacific/Auckland', 'America/Los_Angeles'])(
    'keeps the date whatever the process timezone %s (AC-1, ADR-006)',
    async (tz) => {
      process.env.TZ = tz;
      const seeded = await seed();

      const stored = await update(inputOf(seeded, { date: '0001-01-01' }));

      expect(stored!.date).toBe('0001-01-01');
    },
  );

  it.each([
    ['a wrong version', { version: 2 }],
    ['a wrong expectedDate', { expectedDate: '2026-03-10' }],
  ] as const)(
    'answers null and changes nothing for %s (AC-4)',
    async (_what, overrides) => {
      const seeded = await seed();
      const before = await contributionRowsOf(seeded.workspaceId);
      const stamps = await stampsOf(seeded.id);

      const stored = await update(inputOf(seeded, overrides));

      expect(stored).toBeNull();
      expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
      expect(await stampsOf(seeded.id)).toEqual(stamps);
    },
  );

  it('answers null and changes nothing for the workspaceId of another Workspace (AC-5)', async () => {
    const seeded = await seed();
    const other = await createUserWithWorkspace();
    const before = await contributionRowsOf(seeded.workspaceId);

    const stored = await update(
      inputOf(seeded, { workspaceId: other.workspaceId }),
    );

    expect(stored).toBeNull();
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual(before);
  });

  it('answers null for an unknown id (AC-5)', async () => {
    const seeded = await seed();

    expect(await update(inputOf(seeded, { id: randomUUID() }))).toBeNull();
  });

  it('two edits with the same version: the first writes, the second matches nothing (AC-4, NFR-003)', async () => {
    const seeded = await seed();

    const first = await update(inputOf(seeded, { durationMinutes: 20 }));
    const second = await update(
      inputOf(seeded, { durationMinutes: 30, expectedDate: '2026-03-11' }),
    );

    expect(first!.version).toBe(2);
    expect(second).toBeNull();
    expect(
      (await contributionRowsOf(seeded.workspaceId))[0]!.duration_minutes,
    ).toBe(20);
  });

  describe('findById', () => {
    it('answers the row with its workspaceId and the date as YYYY-MM-DD, whichever Workspace asks (AC-5)', async () => {
      const seeded = await seed();

      const found = await app.unitOfWork.run((tx) =>
        app.contributions.findById(seeded.id, tx),
      );

      expect(found).toEqual({
        id: seeded.id,
        goalId: seeded.goalId,
        date: '2026-03-09',
        durationMinutes: 15,
        note: 'First',
        version: 1,
        workspaceId: seeded.workspaceId,
      });
    });

    it('answers null for an unknown id (AC-5)', async () => {
      const found = await app.unitOfWork.run((tx) =>
        app.contributions.findById(randomUUID(), tx),
      );

      expect(found).toBeNull();
    });
  });
});
