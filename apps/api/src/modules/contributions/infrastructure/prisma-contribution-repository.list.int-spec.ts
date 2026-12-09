import { insertContribution } from '../../../../test/support/contribution-fixtures.js';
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
import type { ContributionListFilter } from '../application/contribution-repository.js';

describe('PrismaContributionRepository.list (int, US-04-05-api AC-1, AC-3, AC-6)', () => {
  let app: ContributionsTestApp;

  beforeEach(async () => {
    app = await compileContributionsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(name = 'Health') {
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
      name: 'Run',
      nameKey: 'run',
      priority: 2,
    });
    return { ...user, projectId, goalId };
  }

  const list = (
    workspaceId: string,
    overrides: Partial<ContributionListFilter> = {},
  ) =>
    app.unitOfWork.run((tx) =>
      app.contributions.list(
        {
          workspaceId,
          from: null,
          to: null,
          goalIds: null,
          after: null,
          take: 100,
          ...overrides,
        },
        tx,
      ),
    );

  const idOf = (n: number) =>
    `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;

  const dates = (rows: { date: string }[]) => rows.map((row) => row.date);

  it('orders by date descending, then id descending, and reads the date as a YYYY-MM-DD string (AC-1)', async () => {
    const user = await seed();
    await insertContribution({ ...user, date: '2026-03-10', id: idOf(1) });
    await insertContribution({ ...user, date: '2026-03-12', id: idOf(2) });
    await insertContribution({ ...user, date: '2026-03-12', id: idOf(3) });
    await insertContribution({ ...user, date: '2026-03-11', id: idOf(4) });

    const rows = await list(user.workspaceId);

    expect(rows.map((row) => row.id)).toEqual([
      idOf(3),
      idOf(2),
      idOf(4),
      idOf(1),
    ]);
    expect(dates(rows)).toEqual([
      '2026-03-12',
      '2026-03-12',
      '2026-03-11',
      '2026-03-10',
    ]);
    expect(rows[0]).toEqual({
      id: idOf(3),
      goalId: user.goalId,
      date: '2026-03-12',
      durationMinutes: 30,
      note: null,
      version: 1,
    });
  });

  it('walks every page by the keyset across a date tie with no repeat and no gap (AC-1)', async () => {
    const user = await seed();
    for (let n = 1; n <= 7; n += 1) {
      await insertContribution({
        ...user,
        date: n <= 4 ? '2026-03-12' : `2026-03-0${n}`,
        id: idOf(n),
      });
    }
    const seen: string[] = [];
    let after: { date: string; id: string } | null = null;

    for (let page = 0; page < 10; page += 1) {
      const rows = await list(user.workspaceId, { after, take: 3 });
      seen.push(...rows.map((row) => row.id));
      if (rows.length < 3) break;
      const last = rows[rows.length - 1]!;
      after = { date: last.date, id: last.id };
    }

    expect(seen).toEqual([
      idOf(4),
      idOf(3),
      idOf(2),
      idOf(1),
      idOf(7),
      idOf(6),
      idOf(5),
    ]);
  });

  it('returns at most take rows (AC-1)', async () => {
    const user = await seed();
    for (let n = 1; n <= 4; n += 1) {
      await insertContribution({ ...user, date: '2026-03-10', id: idOf(n) });
    }

    expect(await list(user.workspaceId, { take: 2 })).toHaveLength(2);
  });

  it('takes both bounds inclusively: a row on each bound is returned (AC-3)', async () => {
    const user = await seed();
    for (const date of [
      '2026-03-09',
      '2026-03-10',
      '2026-03-12',
      '2026-03-13',
    ]) {
      await insertContribution({ ...user, id: undefined, date });
    }

    const rows = await list(user.workspaceId, {
      from: '2026-03-10',
      to: '2026-03-12',
    });

    expect(dates(rows)).toEqual(['2026-03-12', '2026-03-10']);
  });

  it('takes `from` alone and `to` alone (AC-3)', async () => {
    const user = await seed();
    for (const date of ['2026-03-09', '2026-03-10', '2026-03-12']) {
      await insertContribution({ ...user, id: undefined, date });
    }

    expect(dates(await list(user.workspaceId, { from: '2026-03-10' }))).toEqual(
      ['2026-03-12', '2026-03-10'],
    );
    expect(dates(await list(user.workspaceId, { to: '2026-03-10' }))).toEqual([
      '2026-03-10',
      '2026-03-09',
    ]);
  });

  it('filters by the Goal ID set; null means no filter and [] is never sent (AC-3)', async () => {
    const user = await seed();
    const other = await insertGoal({
      workspaceId: user.workspaceId,
      projectId: user.projectId,
      name: 'Swim',
      nameKey: 'swim',
      priority: 2,
    });
    await insertContribution({ ...user, id: undefined, date: '2026-03-10' });
    await insertContribution({
      ...user,
      id: undefined,
      goalId: other,
      date: '2026-03-11',
    });

    const one = await list(user.workspaceId, { goalIds: [other] });
    const both = await list(user.workspaceId, {
      goalIds: [user.goalId, other],
    });
    const none = await list(user.workspaceId, { goalIds: null });

    expect(one.map((row) => row.goalId)).toEqual([other]);
    expect(both).toHaveLength(2);
    expect(none).toHaveLength(2);
  });

  it('combines range, Goal set and cursor as a plain AND (AC-3)', async () => {
    const user = await seed();
    await insertContribution({ ...user, date: '2026-03-10', id: idOf(1) });
    await insertContribution({ ...user, date: '2026-03-11', id: idOf(2) });
    await insertContribution({ ...user, date: '2026-03-12', id: idOf(3) });
    await insertContribution({ ...user, date: '2026-03-20', id: idOf(4) });

    const rows = await list(user.workspaceId, {
      from: '2026-03-10',
      to: '2026-03-15',
      goalIds: [user.goalId],
      after: { date: '2026-03-12', id: idOf(3) },
    });

    expect(rows.map((row) => row.id)).toEqual([idOf(2), idOf(1)]);
  });

  it('never returns a row of another Workspace, even for its Goal ID (AC-6)', async () => {
    const mine = await seed();
    const other = await seed('Career');
    await insertContribution({ ...mine, date: '2026-03-10' });
    await insertContribution({ ...other, date: '2026-03-10' });

    const rows = await list(mine.workspaceId, { goalIds: [other.goalId] });
    const all = await list(mine.workspaceId);

    expect(rows).toEqual([]);
    expect(all.map((row) => row.goalId)).toEqual([mine.goalId]);
  });

  it('has the index contributions_workspace_id_date_id_idx on (workspace_id, date DESC, id DESC) (AC-1)', async () => {
    const result = await db().query<{ indexdef: string }>(
      `SELECT indexdef FROM pg_indexes
        WHERE schemaname = 'app' AND tablename = 'contributions'
          AND indexname = 'contributions_workspace_id_date_id_idx'`,
    );

    expect(result.rowCount).toBe(1);
    expect(result.rows[0]!.indexdef).toMatch(
      /\(workspace_id, date DESC, id DESC\)/,
    );
  });
});
