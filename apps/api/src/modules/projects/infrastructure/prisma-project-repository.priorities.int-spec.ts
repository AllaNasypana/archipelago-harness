import { randomUUID } from 'node:crypto';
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

describe('PrismaProjectRepository.findPriorities (int, US-06-05-api AC-2)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const findPriorities = (ids: string[], workspaceId: string) =>
    app.unitOfWork.run((tx) =>
      app.projects.findPriorities(ids, workspaceId, tx),
    );

  it('answers the priority of an Active and of an archived Project alike (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const active = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const archived = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 3,
      archived: true,
    });

    const rows = await findPriorities([active, archived], user.workspaceId);

    expect([...rows].sort((a, b) => (a.id < b.id ? -1 : 1))).toEqual(
      [
        { id: active, priority: 'P1' },
        { id: archived, priority: 'P3' },
      ].sort((a, b) => (a.id < b.id ? -1 : 1)),
    );
  });

  it('leaves out the Project of another Workspace and an unknown ID (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const stranger = await createUserWithWorkspace();
    const own = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Own',
      nameKey: 'own',
      priority: 2,
    });
    const foreign = await insertProject({
      workspaceId: stranger.workspaceId,
      name: 'Theirs',
      nameKey: 'theirs',
      priority: 1,
    });

    const rows = await findPriorities(
      [own, foreign, randomUUID()],
      user.workspaceId,
    );

    expect(rows).toEqual([{ id: own, priority: 'P2' }]);
  });

  it('answers nothing for no IDs (AC-2)', async () => {
    const user = await createUserWithWorkspace();

    await expect(findPriorities([], user.workspaceId)).resolves.toEqual([]);
  });
});
