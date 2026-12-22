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

describe('PrismaProjectRepository.findActive (int, US-06-03-api AC-4, AC-5)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const findActive = (workspaceId: string) =>
    app.unitOfWork.run((tx) => app.projects.findActive(workspaceId, tx));

  const byId = <T extends { id: string }>(rows: T[]) =>
    [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));

  it('answers id, stored name and priority of the Active Projects of the Workspace only (AC-4, AC-5)', async () => {
    const user = await createUserWithWorkspace();
    const stranger = await createUserWithWorkspace();
    const health = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const work = await insertProject({
      workspaceId: user.workspaceId,
      name: "Здоров'я",
      nameKey: 'zdorovya',
      priority: 3,
    });
    await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
      archived: true,
    });
    await insertProject({
      workspaceId: stranger.workspaceId,
      name: 'Theirs',
      nameKey: 'theirs',
      priority: 2,
    });

    const rows = await findActive(user.workspaceId);

    expect(byId(rows)).toEqual(
      byId([
        { id: health, name: 'Health', priority: 'P1' },
        { id: work, name: "Здоров'я", priority: 'P3' },
      ]),
    );
  });

  it('answers [] for a Workspace without an Active Project (AC-4)', async () => {
    const user = await createUserWithWorkspace();
    await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 2,
      archived: true,
    });

    await expect(findActive(user.workspaceId)).resolves.toEqual([]);
  });
});
