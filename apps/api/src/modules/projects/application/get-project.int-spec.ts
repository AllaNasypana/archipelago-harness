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
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';

describe('GetProject (integration, ADR-011)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const seed = (workspaceId: string) =>
    insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
  const get = (userId: string, projectId: string) =>
    app.getProject.execute({ userId, projectId });

  it('answers the own Project (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    await expect(get(user.id, id)).resolves.toMatchObject({
      id,
      name: 'Health',
      status: 'active',
    });
  });

  it("rejects another Workspace's Project with WorkspaceAccessDeniedError (AC-3)", async () => {
    const owner = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();
    const id = await seed(owner.workspaceId);

    await expect(get(other.id, id)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
  });

  it('rejects an unknown ID with WorkspaceResourceNotFoundError (AC-2)', async () => {
    const user = await createUserWithWorkspace();

    await expect(
      get(user.id, '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11'),
    ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
  });
});
