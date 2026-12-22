import { randomUUID } from 'node:crypto';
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
import type {
  GoalRepository,
  GoalView,
} from '../application/goal-repository.js';

type Query = Parameters<GoalRepository['list']>[0];

/** ADR-018 `uk-x-icu` order of one Priority; byte order differs at the three arrowed boundaries. */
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
const VIEWS = ['active', 'archived', 'all'] as const;

describe('PrismaGoalRepository.list (int, US-03-04-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const list = (workspaceId: string, overrides: Partial<Query> = {}) =>
    app.unitOfWork.run((tx) =>
      app.goals.list(
        {
          workspaceId,
          view: 'active',
          status: null,
          projectId: null,
          priority: null,
          after: null,
          take: 100,
          ...overrides,
        },
        tx,
      ),
    );

  const names = (items: GoalView[]) => items.map((item) => item.name);

  const cursorOf = (item: GoalView): GoalCursor => ({
    priority: item.priority,
    name: item.name,
    id: item.id,
  });

  /** Follows the last item of each page; every page holds at most `take` items. */
  async function walk(
    workspaceId: string,
    take: number,
    overrides: Partial<Query> = {},
  ): Promise<GoalView[]> {
    const all: GoalView[] = [];
    let after: GoalCursor | null = null;
    for (let guard = 0; guard < 100; guard++) {
      const rows: GoalView[] = await list(workspaceId, {
        ...overrides,
        take: take + 1,
        after,
      });
      const items = rows.slice(0, take);
      all.push(...items);
      if (rows.length <= take) return all;
      after = cursorOf(items.at(-1)!);
    }
    throw new Error('the pages never ended');
  }

  async function seedProject(
    workspaceId: string,
    name: string,
    options: { archived?: boolean } = {},
  ) {
    return insertProject({
      workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
      archived: options.archived,
    });
  }

  describe('filters (AC-1, AC-2)', () => {
    interface Seed {
      name: string;
      project: 'live' | 'old';
      priority: 1 | 2 | 3;
      status: 'active' | 'completed';
      archived: boolean;
    }
    const SEEDS: Seed[] = [
      {
        name: 'g1',
        project: 'live',
        priority: 1,
        status: 'active',
        archived: false,
      },
      {
        name: 'g2',
        project: 'live',
        priority: 2,
        status: 'completed',
        archived: false,
      },
      {
        name: 'g3',
        project: 'live',
        priority: 3,
        status: 'active',
        archived: true,
      },
      {
        name: 'g4',
        project: 'old',
        priority: 1,
        status: 'completed',
        archived: true,
      },
      {
        name: 'g5',
        project: 'old',
        priority: 2,
        status: 'active',
        archived: false,
      },
      {
        name: 'g6',
        project: 'live',
        priority: 1,
        status: 'completed',
        archived: true,
      },
    ];

    async function seedAll() {
      const user = await createUserWithWorkspace();
      const projects = {
        live: await seedProject(user.workspaceId, 'Live'),
        old: await seedProject(user.workspaceId, 'Old', { archived: true }),
      };
      for (const seed of SEEDS) {
        await insertGoal({
          workspaceId: user.workspaceId,
          projectId: projects[seed.project],
          name: seed.name,
          nameKey: seed.name,
          priority: seed.priority,
          status: seed.status,
          archived: seed.archived,
        });
      }
      return { ...user, projects };
    }

    const expected = (
      view: (typeof VIEWS)[number],
      filter: {
        status?: Seed['status'];
        project?: Seed['project'];
        priority?: Seed['priority'];
      } = {},
    ) =>
      SEEDS.filter(
        (seed) =>
          (view === 'all' || seed.archived === (view === 'archived')) &&
          (!filter.status || seed.status === filter.status) &&
          (!filter.project || seed.project === filter.project) &&
          (!filter.priority || seed.priority === filter.priority),
      )
        .sort((a, b) => a.priority - b.priority || (a.name < b.name ? -1 : 1))
        .map((seed) => seed.name);

    it.each([
      ['active', ['g1', 'g2', 'g5']],
      ['archived', ['g4', 'g6', 'g3']],
      ['all', ['g1', 'g4', 'g6', 'g2', 'g5', 'g3']],
    ] as const)(
      'lists the %s view by the Goal own archive state only (AC-1)',
      async (view, names_) => {
        const user = await seedAll();

        const items = await list(user.workspaceId, { view });

        expect(names(items)).toEqual(names_);
      },
    );

    it('keeps an active Goal of an archived Project in the active view (AC-1, D-03-21)', async () => {
      const user = await seedAll();

      const items = await list(user.workspaceId, {
        view: 'active',
        projectId: user.projects.old,
      });

      expect(names(items)).toEqual(['g5']);
    });

    it('maps the stored columns to the Goal view (AC-2)', async () => {
      const user = await createUserWithWorkspace();
      const projectId = await seedProject(user.workspaceId, 'Live');
      const id = await insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 3,
        progress: 40,
        description: 'Notes',
        deadline: '2026-06-15',
      });

      const items = await list(user.workspaceId);

      expect(items).toEqual([
        {
          id,
          projectId,
          name: 'Run',
          description: 'Notes',
          priority: 'P3',
          status: 'active',
          archived: false,
          archivedWithProject: false,
          progress: 40,
          deadline: '2026-06-15',
          version: 1,
          createdAt: expect.any(Date),
        },
      ]);
    });

    describe.each(VIEWS)('with view %s', (view) => {
      it.each(['active', 'completed'] as const)(
        'filters status %s alone (AC-2)',
        async (status) => {
          const user = await seedAll();

          const items = await list(user.workspaceId, { view, status });

          expect(names(items)).toEqual(expected(view, { status }));
        },
      );

      it.each(['live', 'old'] as const)(
        'filters Project %s alone (AC-2)',
        async (project) => {
          const user = await seedAll();

          const items = await list(user.workspaceId, {
            view,
            projectId: user.projects[project],
          });

          expect(names(items)).toEqual(expected(view, { project }));
        },
      );

      it.each([
        ['P1', 1],
        ['P2', 2],
        ['P3', 3],
      ] as const)('filters priority %s alone (AC-2)', async (priority, n) => {
        const user = await seedAll();

        const items = await list(user.workspaceId, { view, priority });

        expect(names(items)).toEqual(expected(view, { priority: n }));
      });

      it('ANDs status, Project and priority (AC-2)', async () => {
        const user = await seedAll();

        const items = await list(user.workspaceId, {
          view,
          status: 'completed',
          projectId: user.projects.live,
          priority: 'P1',
        });

        expect(names(items)).toEqual(
          expected(view, { status: 'completed', project: 'live', priority: 1 }),
        );
      });
    });

    it('answers an empty list for a combination nothing matches (AC-2)', async () => {
      const user = await seedAll();

      const items = await list(user.workspaceId, {
        view: 'active',
        status: 'completed',
        projectId: user.projects.old,
        priority: 'P3',
      });

      expect(items).toEqual([]);
    });
  });

  describe('order and paging (AC-3)', () => {
    async function insertIcuSet(
      workspaceId: string,
      projectId: string,
      priority: number,
    ) {
      const shuffled = [...ICU_ORDER.keys()].sort(
        (a, b) => ((a * 7) % 12) - ((b * 7) % 12),
      );
      for (const index of shuffled) {
        await insertGoal({
          workspaceId,
          projectId,
          name: ICU_ORDER[index]!,
          nameKey: `key-${index}`,
          priority,
        });
      }
    }

    it('orders by Priority P1 to P3, then by uk-x-icu name, not by insertion (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const projectId = await seedProject(user.workspaceId, 'Live');
      await insertIcuSet(user.workspaceId, projectId, 2);
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name: 'Zulu',
        nameKey: 'zulu',
        priority: 1,
      });
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name: 'Alpha',
        nameKey: 'alpha',
        priority: 3,
      });

      const items = await list(user.workspaceId);

      expect(names(items)).toEqual(['Zulu', ...ICU_ORDER, 'Alpha']);
    });

    it('orders across Projects: the name decides, not the Project (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const a = await seedProject(user.workspaceId, 'A');
      const b = await seedProject(user.workspaceId, 'B');
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId: b,
        name: 'Alpha',
        nameKey: 'alpha',
        priority: 2,
      });
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId: a,
        name: 'Beta',
        nameKey: 'beta',
        priority: 2,
      });

      expect(names(await list(user.workspaceId))).toEqual(['Alpha', 'Beta']);
    });

    it.each([1, 2, 5])(
      'follows the cursor with take %i: no gap, no repeat, in order (AC-3)',
      async (take) => {
        const user = await createUserWithWorkspace();
        const projectId = await seedProject(user.workspaceId, 'Live');
        await insertIcuSet(user.workspaceId, projectId, 2);
        await insertGoal({
          workspaceId: user.workspaceId,
          projectId,
          name: 'Zulu',
          nameKey: 'zulu',
          priority: 1,
        });

        const items = await walk(user.workspaceId, take);

        expect(names(items)).toEqual(['Zulu', ...ICU_ORDER]);
      },
    );

    it('orders byte-identical names of one Priority by id across a page boundary (AC-3, F3)', async () => {
      const user = await createUserWithWorkspace();
      const ids: string[] = [];
      for (const key of ['one', 'two', 'three', 'four']) {
        const projectId = await seedProject(user.workspaceId, `P ${key}`);
        ids.push(
          await insertGoal({
            workspaceId: user.workspaceId,
            projectId,
            name: 'Same',
            nameKey: 'same',
            priority: 2,
          }),
        );
      }

      const items = await walk(user.workspaceId, 1);

      expect(items.map((item) => item.id)).toEqual([...ids].sort());
    });

    it('returns at most take rows (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const projectId = await seedProject(user.workspaceId, 'Live');
      await insertIcuSet(user.workspaceId, projectId, 1);

      expect(await list(user.workspaceId, { take: 4 })).toHaveLength(4);
    });
  });

  describe('Workspace scope (AC-5)', () => {
    async function twoWorkspaces() {
      const mine = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      const myProject = await seedProject(mine.workspaceId, 'Mine');
      const theirProject = await seedProject(other.workspaceId, 'Theirs');
      await insertGoal({
        workspaceId: mine.workspaceId,
        projectId: myProject,
        name: 'Mine',
        nameKey: 'mine',
        priority: 1,
      });
      await insertGoal({
        workspaceId: other.workspaceId,
        projectId: theirProject,
        name: 'Theirs',
        nameKey: 'theirs',
        priority: 1,
      });
      await insertGoal({
        workspaceId: other.workspaceId,
        projectId: theirProject,
        name: 'Theirs old',
        nameKey: 'theirs-old',
        priority: 1,
        archived: true,
      });
      return { mine, other, myProject, theirProject };
    }

    it.each(VIEWS)(
      'never lists another Workspace under view %s, with a cursor before everything (AC-5)',
      async (view) => {
        const { mine } = await twoWorkspaces();
        const after: GoalCursor = {
          priority: 'P1',
          name: '',
          id: randomUUID(),
        };

        const items = await list(mine.workspaceId, { view, after: null });
        const paged = await list(mine.workspaceId, { view, after });

        expect(names(items)).toEqual(view === 'archived' ? [] : ['Mine']);
        expect(names(paged)).toEqual(view === 'archived' ? [] : ['Mine']);
      },
    );

    it("answers an empty list for another Workspace's projectId (AC-5)", async () => {
      const { mine, theirProject } = await twoWorkspaces();

      for (const view of VIEWS) {
        expect(
          await list(mine.workspaceId, { view, projectId: theirProject }),
        ).toEqual([]);
      }
    });

    it('answers an empty list for an unknown projectId (AC-5)', async () => {
      const { mine } = await twoWorkspaces();

      expect(await list(mine.workspaceId, { projectId: randomUUID() })).toEqual(
        [],
      );
    });

    it('answers an empty list for a Workspace without Goals (AC-5)', async () => {
      const user = await createUserWithWorkspace();

      expect(await list(user.workspaceId, { view: 'all' })).toEqual([]);
    });
  });
});
