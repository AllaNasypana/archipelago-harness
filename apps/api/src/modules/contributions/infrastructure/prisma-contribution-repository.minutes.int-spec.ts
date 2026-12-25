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

const FROM = '2026-03-09';
const BEFORE = '2026-03-16';

describe('PrismaContributionRepository.minutesByGoal (int, US-06-11-api AC-1, AC-5)', () => {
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
    const goal = (name: string, extra: { archived?: boolean } = {}) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
        ...extra,
      });
    return { workspaceId: user.workspaceId, projectId, goal };
  }

  const byGoal = (
    workspaceId: string,
    range: { from: string; before: string } = { from: FROM, before: BEFORE },
  ) =>
    app.unitOfWork.run((tx) =>
      app.contributions.minutesByGoal({ workspaceId, ...range }, tx),
    );
  const sorted = (rows: { goalId: string; minutes: number }[]) =>
    [...rows].sort((a, b) => (a.goalId < b.goalId ? -1 : 1));

  it('sums the minutes of each Goal as a number, one row per Goal (AC-1)', async () => {
    const { workspaceId, goal } = await seed();
    const run = await goal('Run');
    const read = await goal('Read');
    for (const [goalId, durationMinutes] of [
      [run, 30],
      [run, 45],
      [read, 15],
    ] as const) {
      await insertContribution({
        workspaceId,
        goalId,
        date: '2026-03-11',
        durationMinutes,
      });
    }

    const rows = await byGoal(workspaceId);

    expect(sorted(rows)).toEqual(
      sorted([
        { goalId: run, minutes: 75 },
        { goalId: read, minutes: 15 },
      ]),
    );
    expect(typeof rows[0]!.minutes).toBe('number');
  });

  it('answers no row for a Goal without a Contribution in the range and for an empty week (AC-1)', async () => {
    const { workspaceId, goal } = await seed();
    const idle = await goal('Idle');
    const busy = await goal('Busy');
    await insertContribution({
      workspaceId,
      goalId: busy,
      date: '2026-03-20',
      durationMinutes: 20,
    });

    const rows = await byGoal(workspaceId);

    expect(rows).toEqual([]);
    expect(idle).toBeTruthy();
  });

  it.each([
    ['the Sunday before the week', '2026-03-08', false],
    ['the Monday of the week', '2026-03-09', true],
    ['the Sunday of the week', '2026-03-15', true],
    ['the Monday after the week', '2026-03-16', false],
  ])(
    'counts a Contribution on %s (counted: %s) (AC-1)',
    async (_name, date, counted) => {
      const { workspaceId, goal } = await seed();
      const goalId = await goal('Run');
      await insertContribution({
        workspaceId,
        goalId,
        date,
        durationMinutes: 25,
      });

      const rows = await byGoal(workspaceId);

      expect(rows).toEqual(counted ? [{ goalId, minutes: 25 }] : []);
    },
  );

  it('counts a Contribution of an archived, a Completed and an archived-Project Goal (AC-1, BR-022)', async () => {
    const { workspaceId, projectId, goal } = await seed();
    const archived = await goal('Archived', { archived: true });
    const completed = await insertGoal({
      workspaceId,
      projectId,
      name: 'Done',
      nameKey: 'done',
      priority: 2,
      status: 'completed',
    });
    const oldProject = await insertProject({
      workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
      archived: true,
    });
    const legacy = await insertGoal({
      workspaceId,
      projectId: oldProject,
      name: 'Legacy',
      nameKey: 'legacy',
      priority: 2,
    });
    for (const goalId of [archived, completed, legacy]) {
      await insertContribution({
        workspaceId,
        goalId,
        date: '2026-03-12',
        durationMinutes: 10,
      });
    }

    const rows = await byGoal(workspaceId);

    expect(sorted(rows)).toEqual(
      sorted(
        [archived, completed, legacy].map((goalId) => ({
          goalId,
          minutes: 10,
        })),
      ),
    );
  });

  it('leaves out the Contributions of another Workspace (AC-5, NFR-002)', async () => {
    const mine = await seed();
    const theirs = await seed();
    const myGoal = await mine.goal('Run');
    const theirGoal = await theirs.goal('Run');
    await insertContribution({
      workspaceId: mine.workspaceId,
      goalId: myGoal,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    await insertContribution({
      workspaceId: theirs.workspaceId,
      goalId: theirGoal,
      date: '2026-03-10',
      durationMinutes: 99,
    });

    expect(await byGoal(mine.workspaceId)).toEqual([
      { goalId: myGoal, minutes: 20 },
    ]);
    expect(await byGoal(theirs.workspaceId)).toEqual([
      { goalId: theirGoal, minutes: 99 },
    ]);
    expect(await byGoal(crypto.randomUUID())).toEqual([]);
  });

  const allTimeByGoal = (workspaceId: string, goalIds: string[]) =>
    app.unitOfWork.run((tx) =>
      app.contributions.allTimeMinutesByGoal({ workspaceId, goalIds }, tx),
    );

  it('sums every date of each asked Goal as a number, one row per Goal with Contributions (US-07-02-api AC-3)', async () => {
    const { workspaceId, projectId, goal } = await seed();
    const archived = await goal('Archived', { archived: true });
    const completed = await insertGoal({
      workspaceId,
      projectId,
      name: 'Done',
      nameKey: 'done',
      priority: 2,
      status: 'completed',
    });
    const oldProject = await insertProject({
      workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
      archived: true,
    });
    const legacy = await insertGoal({
      workspaceId,
      projectId: oldProject,
      name: 'Legacy',
      nameKey: 'legacy',
      priority: 2,
    });
    const idle = await goal('Idle');
    const notAsked = await goal('Other');
    for (const [goalId, date, durationMinutes] of [
      [archived, '2001-01-01', 10],
      [archived, '2026-03-11', 20],
      [archived, '2031-12-31', 30],
      [completed, '2019-06-15', 15],
      [legacy, '2022-02-02', 25],
      [notAsked, '2026-03-11', 99],
    ] as const) {
      await insertContribution({ workspaceId, goalId, date, durationMinutes });
    }

    const rows = await allTimeByGoal(workspaceId, [
      archived,
      completed,
      legacy,
      idle,
    ]);

    expect(sorted(rows)).toEqual(
      sorted([
        { goalId: archived, minutes: 60 },
        { goalId: completed, minutes: 15 },
        { goalId: legacy, minutes: 25 },
      ]),
    );
    expect(rows.map((row) => typeof row.minutes)).toEqual([
      'number',
      'number',
      'number',
    ]);
  });

  it('answers only the own Goal when asked for a foreign one too (US-07-02-api AC-5)', async () => {
    const mine = await seed();
    const theirs = await seed();
    const own = await mine.goal('Run');
    const foreign = await theirs.goal('Run');
    await insertContribution({
      workspaceId: mine.workspaceId,
      goalId: own,
      date: '2026-03-10',
      durationMinutes: 20,
    });
    await insertContribution({
      workspaceId: theirs.workspaceId,
      goalId: foreign,
      date: '2026-03-10',
      durationMinutes: 99,
    });

    await expect(
      allTimeByGoal(mine.workspaceId, [own, foreign]),
    ).resolves.toEqual([{ goalId: own, minutes: 20 }]);
  });
});
