import { randomUUID } from 'node:crypto';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';

describe('PrismaProjectRepository.findForUpdate (int, US-06-22-api AC-3)', () => {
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
    app.unitOfWork.run((tx) => app.projects.findForUpdate(id, tx));

  it('answers null for an unknown ID', async () => {
    await expect(find(randomUUID())).resolves.toBeNull();
  });

  it.each([false, true])(
    'answers the owner Workspace and the view by ID only, archived %s, as findById does',
    async (archived) => {
      const user = await createUserWithWorkspace();
      const id = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 2,
        description: 'Notes',
        archived,
      });

      const found = await find(id);

      expect(found).toEqual({
        workspaceId: user.workspaceId,
        project: {
          id,
          name: 'Health',
          description: 'Notes',
          priority: 'P2',
          status: archived ? 'archived' : 'active',
          version: 1,
          createdAt: expect.any(Date),
        },
      });
      await expect(
        app.unitOfWork.run((tx) => app.projects.findById(id, tx)),
      ).resolves.toEqual(found);
    },
  );

  it('holds a lock that makes a FOR SHARE of the row wait until the transaction ends', async () => {
    const user = await createUserWithWorkspace();
    const id = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const other = await db().connect();
    try {
      await other.query("SET lock_timeout = '300ms'");

      await app.unitOfWork.run(async (tx) => {
        await app.projects.findForUpdate(id, tx);
        await expect(
          other.query('SELECT id FROM app.projects WHERE id = $1 FOR SHARE', [
            id,
          ]),
        ).rejects.toMatchObject({ code: '55P03' });
      });

      await other.query('SELECT id FROM app.projects WHERE id = $1 FOR SHARE', [
        id,
      ]);
    } finally {
      other.release(true);
    }
  });
});
