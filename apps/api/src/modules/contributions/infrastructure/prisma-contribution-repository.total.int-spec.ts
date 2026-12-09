import { randomUUID } from 'node:crypto';
import { insertContribution } from '../../../../test/support/contribution-fixtures.js';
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
import { insertWeek } from '../../../../test/support/week-fixtures.js';
import type { ContributionTotalFilter } from '../application/contribution-repository.js';

describe('PrismaContributionRepository.total (int, US-04-06-api AC-1..AC-4)', () => {
  let app: ContributionsTestApp;

  beforeEach(async () => {
    app = await compileContributionsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(name = 'Health', goalName = 'Run') {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: goalName,
      nameKey: goalName.toLowerCase(),
      priority: 2,
    });
    return { workspaceId: user.workspaceId, projectId, goalId };
  }

  const total = (
    workspaceId: string,
    overrides: Partial<ContributionTotalFilter> = {},
  ) =>
    app.unitOfWork.run((tx) =>
      app.contributions.total(
        {
          workspaceId,
          from: null,
          to: null,
          goalIds: null,
          excludeId: null,
          ...overrides,
        },
        tx,
      ),
    );

  it('sums minutes and counts every row, more than one page, as numbers (AC-1)', async () => {
    const user = await seed();
    for (let n = 0; n < 30; n += 1) {
      await insertContribution({
        ...user,
        date: '2026-03-10',
        durationMinutes: 10 + n,
      });
    }

    const result = await total(user.workspaceId);

    expect(result).toEqual({
      totalMinutes: 30 * 10 + (29 * 30) / 2,
      count: 30,
    });
    expect(typeof result.totalMinutes).toBe('number');
    expect(typeof result.count).toBe('number');
  });

  it('answers 0 and 0, not null, when nothing matches (AC-4)', async () => {
    const user = await seed();

    expect(await total(user.workspaceId)).toEqual({
      totalMinutes: 0,
      count: 0,
    });
  });

  it('includes both bounds and excludes the day before and after (AC-1)', async () => {
    const user = await seed();
    for (const [date, minutes] of [
      ['2026-03-09', 1],
      ['2026-03-10', 20],
      ['2026-03-12', 300],
      ['2026-03-14', 1000],
      ['2026-03-15', 1400],
    ] as const) {
      await insertContribution({ ...user, date, durationMinutes: minutes });
    }

    expect(
      await total(user.workspaceId, { from: '2026-03-10', to: '2026-03-14' }),
    ).toEqual({ totalMinutes: 1320, count: 3 });
  });

  it('leaves an open side open: from alone and to alone (AC-1)', async () => {
    const user = await seed();
    await insertContribution({
      ...user,
      date: '2026-03-01',
      durationMinutes: 1,
    });
    await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    await insertContribution({
      ...user,
      date: '2026-03-20',
      durationMinutes: 300,
    });

    expect(await total(user.workspaceId, { from: '2026-03-10' })).toEqual({
      totalMinutes: 320,
      count: 2,
    });
    expect(await total(user.workspaceId, { to: '2026-03-10' })).toEqual({
      totalMinutes: 21,
      count: 2,
    });
  });

  it('counts only the given Goals (AC-1, AC-4)', async () => {
    const user = await seed();
    const other = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: user.projectId,
      name: 'Swim',
      nameKey: 'swim',
      priority: 3,
    });
    await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    await insertContribution({
      workspaceId: user.workspaceId,
      goalId: other,
      date: '2026-03-10',
      durationMinutes: 300,
    });

    expect(await total(user.workspaceId, { goalIds: [other] })).toEqual({
      totalMinutes: 300,
      count: 1,
    });
    expect(
      await total(user.workspaceId, { goalIds: [user.goalId, other] }),
    ).toEqual({ totalMinutes: 320, count: 2 });
    expect(await total(user.workspaceId, { goalIds: [randomUUID()] })).toEqual({
      totalMinutes: 0,
      count: 0,
    });
  });

  it('leaves the excludeId row out of the sum and the count (AC-2)', async () => {
    const user = await seed();
    const keep = await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    const drop = await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 300,
    });

    expect(await total(user.workspaceId, { excludeId: drop })).toEqual({
      totalMinutes: 20,
      count: 1,
    });
    expect(await total(user.workspaceId, { excludeId: keep })).toEqual({
      totalMinutes: 300,
      count: 1,
    });
  });

  it('leaves nothing out for an unknown, foreign or out-of-range excludeId (AC-2)', async () => {
    const user = await seed();
    const stranger = await seed('Work', 'Code');
    const foreign = await insertContribution({
      ...stranger,
      date: '2026-03-10',
    });
    const outside = await insertContribution({
      ...user,
      date: '2026-04-10',
      durationMinutes: 300,
    });
    await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 20,
    });

    for (const excludeId of [randomUUID(), foreign, outside]) {
      expect(
        await total(user.workspaceId, {
          from: '2026-03-01',
          to: '2026-03-31',
          excludeId,
        }),
      ).toEqual({ totalMinutes: 20, count: 1 });
    }
  });

  it("never counts another Workspace's rows (AC-4)", async () => {
    const user = await seed();
    const stranger = await seed('Work', 'Code');
    await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    await insertContribution({
      ...stranger,
      date: '2026-03-10',
      durationMinutes: 300,
    });

    expect(await total(user.workspaceId)).toEqual({
      totalMinutes: 20,
      count: 1,
    });
    expect(
      await total(user.workspaceId, { goalIds: [stranger.goalId] }),
    ).toEqual({ totalMinutes: 0, count: 0 });
  });

  it('counts rows of a finalized week and of an archived Goal (AC-1)', async () => {
    const user = await seed();
    const archived = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: user.projectId,
      name: 'Old',
      nameKey: 'old',
      priority: 3,
      archived: true,
    });
    await insertWeek(user.workspaceId, '2026-03-09', true);
    await insertContribution({
      ...user,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    await insertContribution({
      workspaceId: user.workspaceId,
      goalId: archived,
      date: '2026-03-11',
      durationMinutes: 300,
    });

    expect(await total(user.workspaceId)).toEqual({
      totalMinutes: 320,
      count: 2,
    });
  });
});
