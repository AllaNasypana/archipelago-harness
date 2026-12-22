import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import type { GoalCursor } from '../application/goal-cursor.js';

/** ADR-018 `uk-x-icu` order of one Priority; byte order differs from it. */
const ICU_ORDER = [
  'Гра',
  'Ґанок',
  'Енергія',
  'Єдність',
  "Здоров'я",
  'здоров’я',
  'Інвестиції',
  'Їжа',
  'Якість',
  'apple',
  'Apple',
  'Banana',
];

describe('PrismaGoalRepository.eligibleIn (int, US-06-03-api AC-4, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const eligibleIn = (query: {
    workspaceId: string;
    projectIds: string[];
    after?: GoalCursor | null;
    take?: number;
  }) =>
    app.unitOfWork.run((tx) =>
      app.goals.eligibleIn({ after: null, take: 100, ...query }, tx),
    );

  async function workspace() {
    const user = await createUserWithWorkspace();
    const project = (name: string, archived = false) =>
      insertProject({
        workspaceId: user.workspaceId,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
        archived,
      });
    const goal = (
      projectId: string,
      name: string,
      options: {
        priority?: number;
        status?: 'active' | 'completed';
        archived?: boolean;
      } = {},
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name,
        priority: options.priority ?? 2,
        status: options.status,
        archived: options.archived,
      });
    return { ...user, project, goal };
  }

  it('lists only Active, non-archived Goals of the listed Projects of the Workspace (AC-4, AC-5, BR-022)', async () => {
    const mine = await workspace();
    const listed = await mine.project('Health');
    const unlisted = await mine.project('Hidden');
    const eligible = await mine.goal(listed, 'Run');
    await mine.goal(listed, 'Done', { status: 'completed' });
    await mine.goal(listed, 'Shelved', { archived: true });
    await mine.goal(unlisted, 'Elsewhere');
    const stranger = await workspace();
    const foreignProject = await stranger.project('Health');
    await stranger.goal(foreignProject, 'Run');

    const rows = await eligibleIn({
      workspaceId: mine.workspaceId,
      projectIds: [listed, foreignProject],
    });

    expect(rows).toEqual([
      { id: eligible, name: 'Run', priority: 'P2', projectId: listed },
    ]);
  });

  it('answers the Goal of an archived Project only when that Project is listed by the caller (AC-4)', async () => {
    const mine = await workspace();
    const live = await mine.project('Live');
    const old = await mine.project('Old', true);
    await mine.goal(live, 'Run');
    await mine.goal(old, 'Legacy');

    const rows = await eligibleIn({
      workspaceId: mine.workspaceId,
      projectIds: [live],
    });

    expect(rows.map((row) => row.name)).toEqual(['Run']);
  });

  it('answers [] for no listed Project (AC-4)', async () => {
    const mine = await workspace();
    const project = await mine.project('Health');
    await mine.goal(project, 'Run');

    await expect(
      eligibleIn({ workspaceId: mine.workspaceId, projectIds: [] }),
    ).resolves.toEqual([]);
  });

  it('orders by priority, then name in uk-x-icu, then id (AC-4, ADR-018)', async () => {
    const mine = await workspace();
    const first = await mine.project('One');
    const second = await mine.project('Two');
    for (const name of [...ICU_ORDER].reverse()) {
      await mine.goal(first, name, { priority: 2 });
    }
    const p1 = await mine.goal(first, 'Zeta', { priority: 1 });
    const p3 = await mine.goal(first, 'Alpha', { priority: 3 });
    const tieA = await mine.goal(first, 'Same', { priority: 3 });
    const tieB = await mine.goal(second, 'Same', { priority: 3 });

    const rows = await eligibleIn({
      workspaceId: mine.workspaceId,
      projectIds: [first, second],
    });

    expect(rows.map((row) => row.name)).toEqual([
      'Zeta',
      ...ICU_ORDER,
      'Alpha',
      'Same',
      'Same',
    ]);
    expect(rows[0]!.id).toBe(p1);
    expect(rows[1 + ICU_ORDER.length]!.id).toBe(p3);
    expect(rows.slice(-2).map((row) => row.id)).toEqual([tieA, tieB].sort());
    expect(rows[0]!.priority).toBe('P1');
  });

  it('pages by keyset: page 1 plus page 2 equals the unpaged read, with no gap or repeat (AC-4, ADR-013)', async () => {
    const mine = await workspace();
    const first = await mine.project('One');
    const second = await mine.project('Two');
    for (const name of ICU_ORDER) await mine.goal(first, name);
    await mine.goal(first, 'Zeta', { priority: 1 });
    await mine.goal(second, 'Same', { priority: 3 });
    await mine.goal(first, 'Same', { priority: 3 });
    const query = {
      workspaceId: mine.workspaceId,
      projectIds: [first, second],
    };
    const all = await eligibleIn(query);

    const pages: (typeof all)[] = [];
    let after: GoalCursor | null = null;
    for (;;) {
      const page = await eligibleIn({ ...query, after, take: 5 });
      pages.push(page);
      if (page.length < 5) break;
      const last = page.at(-1)!;
      after = { priority: last.priority, name: last.name, id: last.id };
    }

    expect(pages.length).toBeGreaterThan(2);
    expect(pages.flat()).toEqual(all);
    expect(all).toHaveLength(ICU_ORDER.length + 3);
  });

  it('answers no more than `take` rows (AC-4)', async () => {
    const mine = await workspace();
    const project = await mine.project('Health');
    for (const name of ['a', 'b', 'c']) await mine.goal(project, name);

    const rows = await eligibleIn({
      workspaceId: mine.workspaceId,
      projectIds: [project],
      take: 2,
    });

    expect(rows.map((row) => row.name)).toEqual(['a', 'b']);
  });
});
