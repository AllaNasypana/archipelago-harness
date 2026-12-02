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

describe('PrismaProjectRepository.findForShare (int, US-03-01-api AC-5, D-03-14)', () => {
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
    app.unitOfWork.run((tx) => app.projects.findForShare(id, tx));

  it('answers null for an unknown ID', async () => {
    await expect(find(randomUUID())).resolves.toBeNull();
  });

  it.each([false, true])(
    'answers the ID, the owner Workspace and archived %s by ID only',
    async (archived) => {
      const user = await createUserWithWorkspace();
      const id = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
        archived,
      });

      await expect(find(id)).resolves.toEqual({
        id,
        workspaceId: user.workspaceId,
        archived,
      });
    },
  );

  it('holds a lock that makes an UPDATE of the row wait until the transaction ends', async () => {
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
        await app.projects.findForShare(id, tx);
        await expect(
          other.query(
            'UPDATE app.projects SET version = version + 1 WHERE id = $1',
            [id],
          ),
        ).rejects.toMatchObject({ code: '55P03' });
      });

      await other.query(
        'UPDATE app.projects SET version = version + 1 WHERE id = $1',
        [id],
      );
    } finally {
      other.release(true);
    }
  });
});
