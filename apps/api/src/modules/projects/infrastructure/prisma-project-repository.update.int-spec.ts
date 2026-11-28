import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
  projectRowOf,
} from '../../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';
import { ProjectNameTakenError } from '../domain/errors.js';
import type { ProjectChange } from '../application/project-repository.js';

describe('PrismaProjectRepository.update (int, US-02-04-api)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const update = (change: ProjectChange) =>
    app.unitOfWork.run((tx) => app.projects.update(change, tx));

  const seed = (
    workspaceId: string,
    options: {
      name?: string;
      nameKey?: string;
      archived?: boolean;
      description?: string | null;
      priority?: number;
    } = {},
  ) =>
    insertProject({
      workspaceId,
      name: options.name ?? 'Health',
      nameKey: options.nameKey ?? 'health',
      priority: options.priority ?? 2,
      archived: options.archived,
      description: options.description,
    });

  const change = (id: string, overrides: Partial<ProjectChange> = {}) => ({
    id,
    version: 1,
    name: 'Fitness',
    nameKey: 'fitness',
    description: 'Notes' as string | null,
    priority: 'P3' as const,
    ...overrides,
  });

  describe('current version (AC-1)', () => {
    it('writes the columns, the name key and version + 1, keeps the rest and advances updated_at', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const before = (await projectRowOf(id))!;

      const view = await update(change(id));

      expect(view).toEqual({
        id,
        name: 'Fitness',
        description: 'Notes',
        priority: 'P3',
        status: 'active',
        version: 2,
        createdAt: before.created_at,
      });
      const after = (await projectRowOf(id))!;
      expect(after).toMatchObject({
        name: 'Fitness',
        name_key: 'fitness',
        description: 'Notes',
        priority: 3,
        version: 2,
        workspace_id: user.workspaceId,
        archived_at: null,
        created_at: before.created_at,
      });
      expect(after.updated_at.getTime()).toBeGreaterThan(
        before.updated_at.getTime(),
      );
    });

    it('increments the version when the values equal the stored ones', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, {
        description: 'Notes',
        priority: 3,
        name: 'Fitness',
        nameKey: 'fitness',
      });

      const view = await update(change(id));

      expect(view?.version).toBe(2);
      expect((await projectRowOf(id))!.version).toBe(2);
    });

    it.each([
      ['P1', 1],
      ['P2', 2],
      ['P3', 3],
    ] as const)(
      'maps the priority %s to the column %i',
      async (priority, column) => {
        const user = await createUserWithWorkspace();
        const id = await seed(user.workspaceId, { priority: 2 });

        const view = await update(change(id, { priority }));

        expect(view?.priority).toBe(priority);
        expect((await projectRowOf(id))!.priority).toBe(column);
      },
    );

    it('writes a null description as NULL', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, { description: 'Notes' });

      const view = await update(change(id, { description: null }));

      expect(view?.description).toBeNull();
      expect((await projectRowOf(id))!.description).toBeNull();
    });

    it('leaves the other Projects untouched (D-02-03, D-02-04)', async () => {
      const user = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const sibling = await seed(user.workspaceId, {
        name: 'Sibling',
        nameKey: 'sibling',
      });
      const foreign = await seed(other.workspaceId);
      const snapshots = [
        await projectRowOf(sibling),
        await projectRowOf(foreign),
      ];

      await update(change(id));

      expect([
        await projectRowOf(sibling),
        await projectRowOf(foreign),
      ]).toEqual(snapshots);
    });
  });

  describe('name key (AC-2)', () => {
    it.each([
      ['Active', false],
      ['Archived', true],
    ])(
      'rejects the key of another %s Project and leaves the row unchanged',
      async (_n, archived) => {
        const user = await createUserWithWorkspace();
        const id = await seed(user.workspaceId);
        await seed(user.workspaceId, {
          name: 'Fitness',
          nameKey: 'fitness',
          archived,
        });
        const before = await projectRowOf(id);

        await expect(update(change(id))).rejects.toBeInstanceOf(
          ProjectNameTakenError,
        );

        expect(await projectRowOf(id)).toEqual(before);
      },
    );

    it('accepts the own key with another case and apostrophe', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, {
        name: "Здоров'я",
        nameKey: "здоров'я",
      });

      const view = await update(
        change(id, { name: 'Здоров’Я', nameKey: "здоров'я" }),
      );

      expect(view?.name).toBe('Здоров’Я');
      expect((await projectRowOf(id))!.name_key).toBe("здоров'я");
    });

    it('accepts the same name as a Project of another Workspace', async () => {
      const user = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      await seed(other.workspaceId, { name: 'Fitness', nameKey: 'fitness' });

      await expect(update(change(id))).resolves.toMatchObject({
        name: 'Fitness',
      });
    });

    it('lets exactly one of two concurrent renames of two Projects to one free key win', async () => {
      const user = await createUserWithWorkspace();
      const a = await seed(user.workspaceId, { name: 'A1', nameKey: 'a1' });
      const b = await seed(user.workspaceId, { name: 'B1', nameKey: 'b1' });

      const results = await Promise.allSettled([
        update(change(a)),
        update(change(b)),
      ]);

      const rejected = results.filter(
        (result): result is PromiseRejectedResult =>
          result.status === 'rejected',
      );
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(rejected[0]?.reason).toBeInstanceOf(ProjectNameTakenError);
      const rows = [await projectRowOf(a), await projectRowOf(b)];
      expect(rows.filter((row) => row!.name === 'Fitness')).toHaveLength(1);
      expect(rows.filter((row) => row!.version === 1)).toHaveLength(1);
    });
  });

  describe('stale version and Archived (AC-3, AC-4)', () => {
    it.each([
      ['lower', 1, 2],
      ['higher', 9, 2],
    ])(
      'answers null for a %s version and leaves the row unchanged',
      async (_n, sent, stored) => {
        const user = await createUserWithWorkspace();
        const id = await seed(user.workspaceId);
        await update(change(id, { name: 'Health', nameKey: 'health' }));
        const before = await projectRowOf(id);
        expect(before!.version).toBe(stored);

        await expect(update(change(id, { version: sent }))).resolves.toBeNull();

        expect(await projectRowOf(id)).toEqual(before);
      },
    );

    it('answers null for a stale version even when the name key is taken', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      await seed(user.workspaceId, { name: 'Fitness', nameKey: 'fitness' });
      const before = await projectRowOf(id);

      await expect(update(change(id, { version: 5 }))).resolves.toBeNull();

      expect(await projectRowOf(id)).toEqual(before);
    });

    it.each([
      ['current', 1],
      ['stale', 5],
    ])(
      'answers null for an Archived row with the %s version and leaves it unchanged',
      async (_n, version) => {
        const user = await createUserWithWorkspace();
        const id = await seed(user.workspaceId, { archived: true });
        const before = await projectRowOf(id);

        await expect(update(change(id, { version }))).resolves.toBeNull();

        expect(await projectRowOf(id)).toEqual(before);
      },
    );
  });
});
