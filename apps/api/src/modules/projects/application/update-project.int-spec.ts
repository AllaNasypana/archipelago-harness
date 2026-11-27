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
import {
  ProjectArchivedError,
  ProjectNameTakenError,
  ProjectStaleWriteError,
} from '../domain/errors.js';

const UNKNOWN = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

describe('UpdateProject (integration, US-02-04-api)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const seed = (
    workspaceId: string,
    options: { name?: string; nameKey?: string; archived?: boolean } = {},
  ) =>
    insertProject({
      workspaceId,
      name: options.name ?? 'Health',
      nameKey: options.nameKey ?? 'health',
      priority: 2,
      archived: options.archived,
    });

  const edit = (
    userId: string,
    projectId: string,
    overrides: { name?: string; version?: number } = {},
  ) =>
    app.updateProject.execute({
      userId,
      projectId,
      name: overrides.name ?? 'Fitness',
      description: null,
      priority: 'P1',
      version: overrides.version ?? 1,
    });

  it('updates the own Project and returns the view (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    await expect(edit(user.id, id)).resolves.toMatchObject({
      id,
      name: 'Fitness',
      priority: 'P1',
      version: 2,
    });
    expect((await projectRowOf(id))!.name_key).toBe('fitness');
  });

  it('lets exactly one of two edits with one version win (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    const results = await Promise.allSettled([
      edit(user.id, id, { name: 'First' }),
      edit(user.id, id, { name: 'Second' }),
    ]);

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    expect(rejected[0]!.reason).toBeInstanceOf(ProjectStaleWriteError);
    expect((await projectRowOf(id))!.version).toBe(2);
  });

  it('answers ProjectArchivedError for an Archived Project with a stale version (AC-4)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId, { archived: true });
    const before = await projectRowOf(id);

    await expect(edit(user.id, id, { version: 9 })).rejects.toBeInstanceOf(
      ProjectArchivedError,
    );
    expect(await projectRowOf(id)).toEqual(before);
  });

  it('answers ProjectStaleWriteError for a stale version of an Active Project (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    await expect(edit(user.id, id, { version: 9 })).rejects.toBeInstanceOf(
      ProjectStaleWriteError,
    );
  });

  it('rolls back and leaves the row unchanged when the name is taken (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);
    await seed(user.workspaceId, { name: 'Fitness', nameKey: 'fitness' });
    const before = await projectRowOf(id);

    await expect(edit(user.id, id)).rejects.toBeInstanceOf(
      ProjectNameTakenError,
    );
    expect(await projectRowOf(id)).toEqual(before);
  });

  it("rejects another Workspace's Project with WorkspaceAccessDeniedError and leaves the row unchanged (AC-5)", async () => {
    const owner = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();
    const id = await seed(owner.workspaceId);
    const before = await projectRowOf(id);

    await expect(edit(other.id, id)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(await projectRowOf(id)).toEqual(before);
  });

  it('rejects an unknown ID with WorkspaceResourceNotFoundError (AC-5)', async () => {
    const user = await createUserWithWorkspace();

    await expect(edit(user.id, UNKNOWN)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
  });
});
