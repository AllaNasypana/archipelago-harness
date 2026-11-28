import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  projectRowsOf,
} from '../../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';
import { MembershipMissingError } from '../../workspaces/application/caller-workspace.js';
import { ProjectNameTakenError } from '../domain/errors.js';

describe('CreateProject (integration)', () => {
  let app: ProjectsTestApp;

  const create = (userId: string, name: string) =>
    app.createProject.execute({
      userId,
      name,
      description: null,
      priority: 'P1',
    });

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  it("creates the Project in the user's own Workspace (AC-1)", async () => {
    const user = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();

    const view = await create(user.id, 'Health');

    expect(view).toMatchObject({
      name: 'Health',
      status: 'active',
      version: 1,
    });
    expect(
      (await projectRowsOf(user.workspaceId)).map((row) => row.id),
    ).toEqual([view.id]);
    expect(await projectRowsOf(other.workspaceId)).toEqual([]);
  });

  it('lets exactly one of two parallel creates of one name win (AC-4)', async () => {
    const user = await createUserWithWorkspace();

    const results = await Promise.allSettled([
      create(user.id, 'Health'),
      create(user.id, 'Health'),
    ]);

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.reason).toBeInstanceOf(ProjectNameTakenError);
    expect(await projectRowsOf(user.workspaceId)).toHaveLength(1);
  });

  it('treats the three apostrophe variants as one name (AC-4)', async () => {
    const user = await createUserWithWorkspace();

    const results = await Promise.allSettled([
      create(user.id, "Здоров'я"),
      create(user.id, 'Здоров’я'),
      create(user.id, 'Здоровʼя'),
    ]);

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(await projectRowsOf(user.workspaceId)).toHaveLength(1);
  });

  it('refuses a second create of a name that differs only by case (AC-4)', async () => {
    const user = await createUserWithWorkspace();
    await create(user.id, 'Health');

    await expect(create(user.id, 'HEALTH')).rejects.toBeInstanceOf(
      ProjectNameTakenError,
    );
  });

  it('accepts the same name in another Workspace (AC-4)', async () => {
    const first = await createUserWithWorkspace();
    const second = await createUserWithWorkspace();

    await create(first.id, 'Health');

    await expect(create(second.id, 'Health')).resolves.toMatchObject({
      name: 'Health',
    });
  });

  it('fails with MembershipMissingError for a user without a Workspace and writes nothing (AC-1)', async () => {
    const bare = await createUser({ passwordHash: 'fake$pw' });
    const other = await createUserWithWorkspace();

    await expect(create(bare.id, 'Health')).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(await projectRowsOf(other.workspaceId)).toEqual([]);
  });
});
