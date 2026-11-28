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

const UNKNOWN = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

describe('PrismaProjectRepository.findById (int, US-02-03-api)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const find = (id: string) =>
    app.unitOfWork.run((tx) => app.projects.findById(id, tx));

  const seed = (
    workspaceId: string,
    options: {
      archived?: boolean;
      description?: string | null;
      priority?: number;
    } = {},
  ) =>
    insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: options.priority ?? 2,
      ...options,
    });

  it('answers an Active Project and its owner Workspace (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId, { description: 'Notes' });

    const found = await find(id);

    expect(found).toEqual({
      workspaceId: user.workspaceId,
      project: {
        id,
        name: 'Health',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        version: 1,
        createdAt: expect.any(Date),
      },
    });
  });

  it('answers an Archived Project with status archived (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId, { archived: true });

    expect((await find(id))?.project.status).toBe('archived');
  });

  it('keeps a null description (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId, { description: null });

    expect((await find(id))?.project.description).toBeNull();
  });

  it('answers null for an unknown UUID (AC-2)', async () => {
    await expect(find(UNKNOWN)).resolves.toBeNull();
  });

  it('finds an uppercase ID and answers the stored lowercase id (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    const id = await seed(user.workspaceId);

    const found = await find(id.toUpperCase());

    expect(found?.project.id).toBe(id);
  });

  it("finds another Workspace's row: no Workspace filter (AC-3)", async () => {
    const owner = await createUserWithWorkspace();
    await createUserWithWorkspace();
    const id = await seed(owner.workspaceId);

    expect((await find(id))?.workspaceId).toBe(owner.workspaceId);
  });
});
