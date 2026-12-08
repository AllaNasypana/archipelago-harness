import { randomUUID } from 'node:crypto';
import { contributionRowsOf } from '../../../../test/support/contribution-fixtures.js';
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
import type { NewContribution } from '../application/contribution-repository.js';

describe('PrismaContributionRepository.create (int, US-04-04-api AC-1, AC-3)', () => {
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
    return { ...user, projectId, goalId };
  }

  const inputOf = (
    seeded: { workspaceId: string; goalId: string },
    overrides: Partial<NewContribution> = {},
  ): NewContribution => ({
    workspaceId: seeded.workspaceId,
    goalId: seeded.goalId,
    date: '2026-03-10',
    durationMinutes: 90,
    note: null,
    requestId: randomUUID(),
    ...overrides,
  });

  const create = (input: NewContribution) =>
    app.unitOfWork.run((tx) => app.contributions.create(input, tx));

  it('stores one row and answers it with version 1, the date as YYYY-MM-DD and the note (AC-1)', async () => {
    const seeded = await seed();
    const input = inputOf(seeded, { note: 'Morning run' });

    const stored = await create(input);

    expect(stored).toEqual({
      id: expect.any(String),
      goalId: seeded.goalId,
      date: '2026-03-10',
      durationMinutes: 90,
      note: 'Morning run',
      version: 1,
    });
    expect(await contributionRowsOf(seeded.workspaceId)).toEqual([
      {
        id: stored.id,
        workspace_id: seeded.workspaceId,
        goal_id: seeded.goalId,
        date: '2026-03-10',
        duration_minutes: 90,
        note: 'Morning run',
        version: 1,
        request_id: input.requestId,
      },
    ]);
  });

  it('stores a null note as null (AC-1)', async () => {
    const seeded = await seed();

    const stored = await create(inputOf(seeded));

    expect(stored.note).toBeNull();
    expect((await contributionRowsOf(seeded.workspaceId))[0]!.note).toBeNull();
  });

  it.each(['Pacific/Auckland', 'America/Los_Angeles'])(
    'keeps the date and the bounds 0001-01-01 and 9999-12-31 whatever the process timezone %s (AC-1, ADR-006)',
    async (tz) => {
      process.env.TZ = tz;
      const seeded = await seed();

      const first = await create(inputOf(seeded, { date: '2026-03-10' }));
      const low = await create(inputOf(seeded, { date: '0001-01-01' }));
      const high = await create(inputOf(seeded, { date: '9999-12-31' }));

      expect([first.date, low.date, high.date]).toEqual([
        '2026-03-10',
        '0001-01-01',
        '9999-12-31',
      ]);
      expect(
        (await contributionRowsOf(seeded.workspaceId))
          .map((row) => row.date)
          .sort(),
      ).toEqual(['0001-01-01', '2026-03-10', '9999-12-31']);
    },
  );

  it('allows several rows for the same Goal and day with different requestIds (AC-1)', async () => {
    const seeded = await seed();

    await create(inputOf(seeded));
    await create(inputOf(seeded));

    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(2);
  });

  /** A raw insert, to probe the table's own constraints without the adapter. */
  const insertRaw = (row: {
    workspaceId: string;
    goalId: string;
    durationMinutes?: number;
    requestId?: string;
  }) =>
    db().query(
      `INSERT INTO app.contributions (workspace_id, goal_id, date, duration_minutes, request_id)
       VALUES ($1, $2, '2026-03-10'::date, $3, $4)`,
      [
        row.workspaceId,
        row.goalId,
        row.durationMinutes ?? 30,
        row.requestId ?? randomUUID(),
      ],
    );

  it.each([0, 1441, -5])(
    'refuses a duration of %i with the table CHECK and stores nothing (AC-3)',
    async (durationMinutes) => {
      const seeded = await seed();

      await expect(insertRaw({ ...seeded, durationMinutes })).rejects.toThrow(
        /contributions_duration_minutes_check/,
      );

      expect(await contributionRowsOf(seeded.workspaceId)).toEqual([]);
    },
  );

  it.each([1, 1440])(
    'accepts the duration bound %i (AC-3)',
    async (durationMinutes) => {
      const seeded = await seed();

      await create(inputOf(seeded, { durationMinutes }));

      expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(1);
    },
  );

  it('refuses a Goal of another Workspace with the composite foreign key (NFR-002, ADR-011)', async () => {
    const owner = await seed();
    const other = await createUserWithWorkspace();

    await expect(
      insertRaw({ workspaceId: other.workspaceId, goalId: owner.goalId }),
    ).rejects.toThrow(/foreign key constraint/);

    expect(await contributionRowsOf(other.workspaceId)).toEqual([]);
    expect(await contributionRowsOf(owner.workspaceId)).toEqual([]);
  });

  it('keeps (workspace, request_id) unique at the database, without an HTTP behaviour (ADR-016 §3)', async () => {
    const seeded = await seed();
    const requestId = randomUUID();
    await create(inputOf(seeded, { requestId }));

    await expect(insertRaw({ ...seeded, requestId })).rejects.toThrow(
      /contributions_workspace_id_request_id_key/,
    );

    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(1);
  });

  it('does not delete a Goal that has a Contribution (RESTRICT)', async () => {
    const seeded = await seed();
    await create(inputOf(seeded));

    await expect(
      db().query('DELETE FROM app.goals WHERE id = $1', [seeded.goalId]),
    ).rejects.toThrow(/foreign key constraint/);
  });
});
