import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProjectRaw,
  projectRowsOf,
} from '../../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';
import type { NewProject } from '../application/project-repository.js';
import { ProjectNameTakenError } from '../domain/errors.js';

describe('PrismaProjectRepository.create', () => {
  let app: ProjectsTestApp;

  const create = (project: NewProject) =>
    app.unitOfWork.run((tx) => app.projects.create(project, tx));
  const project = (
    workspaceId: string,
    overrides: Partial<NewProject> = {},
  ): NewProject => ({
    workspaceId,
    name: 'Health',
    nameKey: 'health',
    description: 'Notes',
    priority: 'P2',
    ...overrides,
  });

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  it('inserts an Active Project at version 1 and answers its read model (AC-1)', async () => {
    const { workspaceId } = await createUserWithWorkspace();

    const view = await create(project(workspaceId));

    expect(view).toEqual({
      id: expect.any(String),
      name: 'Health',
      description: 'Notes',
      priority: 'P2',
      status: 'active',
      version: 1,
      createdAt: expect.any(Date),
    });
    const [row] = await projectRowsOf(workspaceId);
    expect(row).toMatchObject({
      id: view.id,
      workspace_id: workspaceId,
      name: 'Health',
      name_key: 'health',
      description: 'Notes',
      priority: 2,
      version: 1,
      archived_at: null,
    });
    expect(row!.created_at).toEqual(view.createdAt);
  });

  it.each([
    ['P1', 1],
    ['P2', 2],
    ['P3', 3],
  ] as const)(
    'stores %s as %i and reads it back (AC-1)',
    async (priority, column) => {
      const { workspaceId } = await createUserWithWorkspace();

      const view = await create(project(workspaceId, { priority }));

      expect(view.priority).toBe(priority);
      expect((await projectRowsOf(workspaceId))[0]!.priority).toBe(column);
    },
  );

  it('stores a null Description as null (AC-1)', async () => {
    const { workspaceId } = await createUserWithWorkspace();

    const view = await create(project(workspaceId, { description: null }));

    expect(view.description).toBeNull();
    expect((await projectRowsOf(workspaceId))[0]!.description).toBeNull();
  });

  it.each([0, 4])(
    'refuses a raw priority %i through the CHECK (AC-3)',
    async (priority) => {
      const { workspaceId } = await createUserWithWorkspace();

      await expect(
        insertProjectRaw({
          workspaceId,
          name: 'Raw',
          nameKey: 'raw',
          priority,
        }),
      ).rejects.toMatchObject({ constraint: 'projects_priority_check' });
      expect(await projectRowsOf(workspaceId)).toEqual([]);
    },
  );

  it('rejects the same name key in the same Workspace with ProjectNameTakenError (AC-4)', async () => {
    const { workspaceId } = await createUserWithWorkspace();
    await create(project(workspaceId));

    await expect(
      create(project(workspaceId, { name: 'HEALTH' })),
    ).rejects.toBeInstanceOf(ProjectNameTakenError);
    expect(await projectRowsOf(workspaceId)).toHaveLength(1);
  });

  it('accepts the same name key in another Workspace (AC-4)', async () => {
    const first = await createUserWithWorkspace();
    const second = await createUserWithWorkspace();
    await create(project(first.workspaceId));

    await expect(create(project(second.workspaceId))).resolves.toMatchObject({
      name: 'Health',
    });
    expect(await projectRowsOf(second.workspaceId)).toHaveLength(1);
  });

  it('rethrows any other failure, such as an unknown Workspace, unchanged (AC-4)', async () => {
    const error: unknown = await create(
      project('00000000-0000-7000-8000-000000000000'),
    ).then(
      () => undefined,
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ProjectNameTakenError);
    expect(error).toMatchObject({ code: 'P2003' });
  });
});
