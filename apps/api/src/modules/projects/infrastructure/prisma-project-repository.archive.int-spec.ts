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

const AT = new Date('2026-03-05T10:00:00.000Z');

describe('PrismaProjectRepository.archive / restore (int, US-02-05-api)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const archive = (id: string) =>
    app.unitOfWork.run((tx) => app.projects.archive(id, AT, tx));
  const restore = (id: string) =>
    app.unitOfWork.run((tx) => app.projects.restore(id, tx));
  const seed = (
    workspaceId: string,
    options: { name?: string; archived?: boolean } = {},
  ) =>
    insertProject({
      workspaceId,
      name: options.name ?? 'Health',
      nameKey: (options.name ?? 'Health').toLowerCase(),
      priority: 2,
      archived: options.archived,
    });

  describe('archive (AC-1, AC-3)', () => {
    it('archives an Active row: view, version + 1, the exact archived_at, name and priority kept (AC-1)', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const before = (await projectRowOf(id))!;

      const view = await archive(id);

      expect(view).toEqual({
        id,
        name: 'Health',
        description: null,
        priority: 'P2',
        status: 'archived',
        version: before.version + 1,
        createdAt: before.created_at,
      });
      const after = (await projectRowOf(id))!;
      expect(after.archived_at).toEqual(AT);
      expect(after).toMatchObject({
        name: before.name,
        name_key: before.name_key,
        priority: before.priority,
        workspace_id: before.workspace_id,
        version: before.version + 1,
      });
    });

    it('leaves the other Projects of the same and of another Workspace untouched (AC-1)', async () => {
      const user = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const sibling = await seed(user.workspaceId, { name: 'Sibling' });
      const foreign = await seed(other.workspaceId);
      const snapshots = [
        await projectRowOf(sibling),
        await projectRowOf(foreign),
      ];

      await archive(id);

      expect([
        await projectRowOf(sibling),
        await projectRowOf(foreign),
      ]).toEqual(snapshots);
    });

    it('answers null for an Archived row and leaves it unchanged, version and updated_at included (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, { archived: true });
      const before = await projectRowOf(id);

      await expect(archive(id)).resolves.toBeNull();

      expect(await projectRowOf(id)).toEqual(before);
    });

    it('answers null for an unknown ID (AC-3)', async () => {
      await expect(
        archive('0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11'),
      ).resolves.toBeNull();
    });
  });

  describe('restore (AC-2, AC-3)', () => {
    it('restores an Archived row: view, archived_at NULL, version + 1 (AC-2)', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, { archived: true });
      const before = (await projectRowOf(id))!;

      const view = await restore(id);

      expect(view).toEqual({
        id,
        name: 'Health',
        description: null,
        priority: 'P2',
        status: 'active',
        version: before.version + 1,
        createdAt: before.created_at,
      });
      const after = (await projectRowOf(id))!;
      expect(after.archived_at).toBeNull();
      expect(after.version).toBe(before.version + 1);
      expect(after.name_key).toBe(before.name_key);
    });

    it('leaves the other Projects untouched (AC-2)', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId, { archived: true });
      const sibling = await seed(user.workspaceId, {
        name: 'Sibling',
        archived: true,
      });
      const before = await projectRowOf(sibling);

      await restore(id);

      expect(await projectRowOf(sibling)).toEqual(before);
    });

    it('answers null for an Active row and leaves it unchanged, version and updated_at included (AC-3)', async () => {
      const user = await createUserWithWorkspace();
      const id = await seed(user.workspaceId);
      const before = await projectRowOf(id);

      await expect(restore(id)).resolves.toBeNull();

      expect(await projectRowOf(id)).toEqual(before);
    });
  });
});
