import { FakeClock } from '../../../../test/support/fake-clock.js';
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
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';

const UNKNOWN = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NOW = new Date('2026-03-05T10:00:00.000Z');

describe('ArchiveProject / RestoreProject (integration, US-02-05-api)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule({ clock: new FakeClock(NOW) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const seed = (workspaceId: string, archived = false) =>
    insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 2,
      archived,
    });

  it('archives then restores the own Project, each step version + 1, archived_at from the Clock (AC-1, AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    await expect(
      app.archiveProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ id, status: 'archived', version: 2 });
    expect((await projectRowOf(id))!.archived_at).toEqual(NOW);

    await expect(
      app.restoreProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ id, status: 'active', version: 3 });
    expect((await projectRowOf(id))!.archived_at).toBeNull();
  });

  it('answers the current Project and changes nothing on a repeat of either transition (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);
    await expect(
      app.restoreProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ status: 'active', version: 1 });
    expect(await projectRowOf(id)).toMatchObject({ version: 1 });

    await app.archiveProject.execute({ userId: user.id, projectId: id });
    const archived = await projectRowOf(id);
    await expect(
      app.archiveProject.execute({ userId: user.id, projectId: id }),
    ).resolves.toMatchObject({ status: 'archived', version: 2 });

    expect(await projectRowOf(id)).toEqual(archived);
  });

  it('lets two concurrent archives both answer the Archived Project and bumps the version once (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    const results = await Promise.all([
      app.archiveProject.execute({ userId: user.id, projectId: id }),
      app.archiveProject.execute({ userId: user.id, projectId: id }),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'archived',
      'archived',
    ]);
    expect((await projectRowOf(id))!.version).toBe(2);
  });

  it.each(['archiveProject', 'restoreProject'] as const)(
    "%s rejects another Workspace's Project with WorkspaceAccessDeniedError and leaves the row unchanged (AC-5)",
    async (name) => {
      const owner = await createUserWithWorkspace();
      const other = await createUserWithWorkspace();
      const id = await seed(owner.workspaceId, name === 'restoreProject');
      const before = await projectRowOf(id);

      await expect(
        app[name].execute({ userId: other.id, projectId: id }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
      expect(await projectRowOf(id)).toEqual(before);
    },
  );

  it.each(['archiveProject', 'restoreProject'] as const)(
    '%s rejects an unknown ID with WorkspaceResourceNotFoundError (AC-5)',
    async (name) => {
      const user = await createUserWithWorkspace();

      await expect(
        app[name].execute({ userId: user.id, projectId: UNKNOWN }),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
    },
  );
});
