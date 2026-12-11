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
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import type { DeleteContributionInput } from '../application/contribution-repository.js';

describe('PrismaContributionRepository.delete (int, US-04-08-api AC-1, AC-3, AC-4)', () => {
  let app: ContributionsTestApp;

  beforeEach(async () => {
    app = await compileContributionsTestModule();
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
    const otherId = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: '2026-03-09',
      durationMinutes: 20,
      note: 'Second',
    });
    return { ...user, goalId, id, otherId };
  }

  const inputOf = (
    seeded: { id: string; workspaceId: string },
    overrides: Partial<DeleteContributionInput> = {},
  ): DeleteContributionInput => ({
    id: seeded.id,
    workspaceId: seeded.workspaceId,
    expectedDate: '2026-03-09',
    ...overrides,
  });

  const remove = (input: DeleteContributionInput) =>
    app.unitOfWork.run((tx) => app.contributions.delete(input, tx));

  it('removes only the row matching id, Workspace and date, and answers true (AC-1)', async () => {
    const seeded = await seed();

    expect(await remove(inputOf(seeded))).toBe(true);

    const rows = await contributionRowsOf(seeded.workspaceId);
    expect(rows.map((row) => row.id)).toEqual([seeded.otherId]);
  });

  it('answers false the second time (AC-3)', async () => {
    const seeded = await seed();
    await remove(inputOf(seeded));

    expect(await remove(inputOf(seeded))).toBe(false);
    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(1);
  });

  it('answers false and removes nothing for a wrong expectedDate (AC-3)', async () => {
    const seeded = await seed();

    expect(await remove(inputOf(seeded, { expectedDate: '2026-03-10' }))).toBe(
      false,
    );

    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(2);
  });

  it('answers false and removes nothing for the workspaceId of another Workspace (AC-4)', async () => {
    const seeded = await seed();
    const other = await createUserWithWorkspace();

    expect(
      await remove(inputOf(seeded, { workspaceId: other.workspaceId })),
    ).toBe(false);

    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(2);
  });

  it('answers false for an unknown id and removes nothing (AC-3)', async () => {
    const seeded = await seed();

    expect(await remove(inputOf(seeded, { id: randomUUID() }))).toBe(false);

    expect(await contributionRowsOf(seeded.workspaceId)).toHaveLength(2);
  });
});
