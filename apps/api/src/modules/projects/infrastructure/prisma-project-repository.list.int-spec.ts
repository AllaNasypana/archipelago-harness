import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';
import {
  parseProjectCursor,
  type ProjectCursor,
} from '../application/project-cursor.js';
import type { ProjectView } from '../application/project-repository.js';
import type { ProjectStatusFilter } from '../domain/project-status-filter.js';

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
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

describe('Project list (int, US-02-02-api)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const list = (
    userId: string,
    options: {
      status?: ProjectStatusFilter;
      limit?: number;
      after?: ProjectCursor | null;
    } = {},
  ) =>
    app.listProjects.execute({
      userId,
      status: options.status ?? 'active',
      limit: options.limit ?? 100,
      after: options.after ?? null,
    });

  /** Follows `nextCursor` to `null`; every page must hold at most `limit` items. */
  async function walk(
    userId: string,
    status: ProjectStatusFilter,
    limit: number,
  ): Promise<ProjectView[]> {
    const all: ProjectView[] = [];
    let after: ProjectCursor | null = null;
    for (let guard = 0; guard < 100; guard++) {
      const page = await list(userId, { status, limit, after });
      expect(page.items.length).toBeLessThanOrEqual(limit);
      all.push(...page.items);
      if (page.nextCursor === null) return all;
      after = parseProjectCursor(page.nextCursor);
      expect(after).not.toBeNull();
    }
    throw new Error('the pages never ended');
  }

  /** The ICU set in shuffled insertion order, with ids whose ascending order is the reverse of the expected one. */
  async function insertIcuSet(
    workspaceId: string,
    options: { priority?: number; archived?: boolean } = {},
  ) {
    const shuffled = [...ICU_ORDER.keys()].sort(
      (a, b) => ((a * 7) % 12) - ((b * 7) % 12),
    );
    for (const index of shuffled) {
      await insertProject({
        workspaceId,
        name: ICU_ORDER[index]!,
        nameKey: `key-${index}`,
        priority: options.priority ?? 2,
        archived: options.archived,
        id: uuid(100 - index),
      });
    }
  }

  const names = (items: { name: string }[]) => items.map((item) => item.name);

  describe('status filter (AC-1, AC-2)', () => {
    async function mixed() {
      const user = await createUserWithWorkspace();
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Live',
        nameKey: 'live',
        priority: 1,
      });
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Old',
        nameKey: 'old',
        priority: 1,
        archived: true,
      });
      return user;
    }

    it('lists only Active Projects by default, with the D-02-10 shape (AC-1)', async () => {
      const user = await mixed();

      const page = await list(user.id);

      expect(page).toEqual({
        items: [
          {
            id: expect.any(String),
            name: 'Live',
            description: null,
            priority: 'P1',
            status: 'active',
            version: 1,
            createdAt: expect.any(Date),
          },
        ],
        nextCursor: null,
      });
    });

    it('lists only Archived Projects for archived, each with status archived (AC-2)', async () => {
      const user = await mixed();

      const page = await list(user.id, { status: 'archived' });

      expect(page.items.map((i) => [i.name, i.status])).toEqual([
        ['Old', 'archived'],
      ]);
    });

    it('lists both for all, with the right status per item (AC-2)', async () => {
      const user = await mixed();

      const page = await list(user.id, { status: 'all' });

      expect(page.items.map((i) => [i.name, i.status])).toEqual([
        ['Live', 'active'],
        ['Old', 'archived'],
      ]);
    });
  });

  describe('order (AC-3)', () => {
    it.each(['active', 'archived', 'all'] as const)(
      'orders one Priority by uk-x-icu name, not by id or insertion, for %s (AC-3)',
      async (status) => {
        const user = await createUserWithWorkspace();
        await insertIcuSet(user.workspaceId, {
          archived: status === 'archived',
        });

        const page = await list(user.id, { status });

        expect(names(page.items)).toEqual(ICU_ORDER);
      },
    );

    it('orders P1 before P2 before P3, then by name (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const rows: [string, number][] = [
        ['Zeta', 3],
        ['Beta', 2],
        ['Yankee', 1],
        ['Alpha', 3],
        ['Apple', 2],
        ['Xray', 1],
      ];
      for (const [i, [name, priority]] of rows.entries()) {
        await insertProject({
          workspaceId: user.workspaceId,
          name,
          nameKey: `k${i}`,
          priority,
          id: uuid(50 - i),
        });
      }

      const page = await list(user.id);

      expect(page.items.map((i) => [i.priority, i.name])).toEqual([
        ['P1', 'Xray'],
        ['P1', 'Yankee'],
        ['P2', 'Apple'],
        ['P2', 'Beta'],
        ['P3', 'Alpha'],
        ['P3', 'Zeta'],
      ]);
    });
  });

  describe('Workspace scope (AC-4)', () => {
    it('never lists another Workspace, and answers an empty page for an empty one (AC-4)', async () => {
      const owner = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      await insertProject({
        workspaceId: owner.workspaceId,
        name: 'Mine',
        nameKey: 'mine',
        priority: 1,
      });

      expect(await list(other.id)).toEqual({ items: [], nextCursor: null });
      expect(await list(other.id, { status: 'all' })).toEqual({
        items: [],
        nextCursor: null,
      });
      expect(names((await list(owner.id)).items)).toEqual(['Mine']);
    });

    it("keeps each Workspace's rows apart when both have Projects (AC-4)", async () => {
      const a = await createUserWithWorkspace();
      const b = await createUserWithWorkspace();
      await insertProject({
        workspaceId: a.workspaceId,
        name: 'A-one',
        nameKey: 'a1',
        priority: 1,
      });
      await insertProject({
        workspaceId: b.workspaceId,
        name: 'B-one',
        nameKey: 'b1',
        priority: 1,
      });

      expect(names((await list(a.id, { status: 'all' })).items)).toEqual([
        'A-one',
      ]);
      expect(names((await list(b.id, { status: 'all' })).items)).toEqual([
        'B-one',
      ]);
    });

    it("never reaches another Workspace's rows through a cursor (AC-4)", async () => {
      const a = await createUserWithWorkspace();
      const b = await createUserWithWorkspace();
      for (const [i, name] of ['Aa', 'Ab', 'Ac'].entries()) {
        await insertProject({
          workspaceId: a.workspaceId,
          name,
          nameKey: `a${i}`,
          priority: 1,
        });
      }
      await insertProject({
        workspaceId: b.workspaceId,
        name: 'Zz-mine',
        nameKey: 'bz',
        priority: 1,
      });
      const first = await list(a.id, { limit: 1 });
      const after = parseProjectCursor(first.nextCursor!);

      const page = await list(b.id, { after });

      expect(names(page.items)).toEqual(['Zz-mine']);
    });
  });

  describe('paging (AC-5)', () => {
    it.each([1, 2, 5])(
      'walks the ICU set with limit %i, equal to the AC-3 order with no gap or repeat (AC-5)',
      async (limit) => {
        const user = await createUserWithWorkspace();
        await insertIcuSet(user.workspaceId);

        const all = await walk(user.id, 'active', limit);

        expect(names(all)).toEqual(ICU_ORDER);
      },
    );

    it('pages across priorities in order (AC-3, AC-5)', async () => {
      const user = await createUserWithWorkspace();
      for (const [i, priority] of [3, 1, 2, 1, 3, 2].entries()) {
        await insertProject({
          workspaceId: user.workspaceId,
          name: `N${i}`,
          nameKey: `k${i}`,
          priority,
        });
      }

      const all = await walk(user.id, 'active', 1);

      expect(all.map((p) => [p.priority, p.name])).toEqual([
        ['P1', 'N1'],
        ['P1', 'N3'],
        ['P2', 'N2'],
        ['P2', 'N5'],
        ['P3', 'N0'],
        ['P3', 'N4'],
      ]);
    });

    it('answers a null nextCursor on a last page of exactly limit rows (AC-5)', async () => {
      const user = await createUserWithWorkspace();
      for (const [i, name] of ['A1', 'B2', 'C3', 'D4'].entries()) {
        await insertProject({
          workspaceId: user.workspaceId,
          name,
          nameKey: `k${i}`,
          priority: 1,
        });
      }

      const first = await list(user.id, { limit: 2 });
      const second = await list(user.id, {
        limit: 2,
        after: parseProjectCursor(first.nextCursor!),
      });

      expect(names(first.items)).toEqual(['A1', 'B2']);
      expect(first.nextCursor).not.toBeNull();
      expect(names(second.items)).toEqual(['C3', 'D4']);
      expect(second.nextCursor).toBeNull();
      expect((await list(user.id, { limit: 4 })).nextCursor).toBeNull();
    });

    it.each([
      ["Здоров'я", 'здоров’я'],
      ['Якість', 'apple'],
      ['apple', 'Apple'],
    ])(
      'continues from %s to %s across the page boundary (AC-5)',
      async (from, to) => {
        const user = await createUserWithWorkspace();
        await insertIcuSet(user.workspaceId);
        const index = ICU_ORDER.indexOf(from);

        const first = await list(user.id, { limit: index + 1 });
        const second = await list(user.id, {
          limit: 1,
          after: parseProjectCursor(first.nextCursor!),
        });

        expect(first.items.at(-1)!.name).toBe(from);
        expect(names(second.items)).toEqual([to]);
      },
    );

    it('applies a cursor under another status to that filter only (AC-5)', async () => {
      const user = await createUserWithWorkspace();
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'A-live',
        nameKey: 'k1',
        priority: 1,
      });
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'B-live',
        nameKey: 'k2',
        priority: 1,
      });
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'C-old',
        nameKey: 'k3',
        priority: 1,
        archived: true,
      });
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'A-old',
        nameKey: 'k4',
        priority: 1,
        archived: true,
      });
      const first = await list(user.id, { status: 'all', limit: 2 });
      const after = parseProjectCursor(first.nextCursor!);

      const archived = await list(user.id, { status: 'archived', after });
      const active = await list(user.id, { status: 'active', after });

      expect(names(first.items)).toEqual(['A-live', 'A-old']);
      expect(names(archived.items)).toEqual(['C-old']);
      expect(names(active.items)).toEqual(['B-live']);
    });

    it('splits two byte-identical names by id with limit 1 (AC-3, AC-5)', async () => {
      const user = await createUserWithWorkspace();
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Same',
        nameKey: 'same-b',
        priority: 1,
        id: uuid(2),
      });
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Same',
        nameKey: 'same-a',
        priority: 1,
        id: uuid(1),
      });
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Zed',
        nameKey: 'zed',
        priority: 1,
        id: uuid(3),
      });

      const all = await walk(user.id, 'active', 1);

      expect(all.map((p) => p.id)).toEqual([uuid(1), uuid(2), uuid(3)]);
    });
  });
});
