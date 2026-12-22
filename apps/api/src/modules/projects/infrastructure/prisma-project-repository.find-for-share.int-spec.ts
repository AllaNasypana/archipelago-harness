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

describe('PrismaProjectRepository.findManyForShare (int, US-06-26-api AC-3)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const findMany = (ids: string[]) =>
    app.unitOfWork.run((tx) => app.projects.findManyForShare(ids, tx));

  async function seedProjects() {
    const user = await createUserWithWorkspace();
    const ids = [
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
      }),
      await insertProject({
        workspaceId: user.workspaceId,
        name: 'Mind',
        nameKey: 'mind',
        priority: 2,
        archived: true,
      }),
    ];
    return { user, ids };
  }

  it('answers the Projects ascending by ID, whatever the order asked, with owner and archived state (AC-3)', async () => {
    const { user, ids } = await seedProjects();
    const sorted = [...ids].sort();

    const rows = await findMany([...sorted].reverse());

    expect(rows.map((row) => row.id)).toEqual(sorted);
    expect(rows).toEqual(
      sorted.map((id) => ({
        id,
        workspaceId: user.workspaceId,
        archived: id === ids[1],
      })),
    );
  });

  it('leaves out an unknown ID (AC-3)', async () => {
    const { ids } = await seedProjects();

    const rows = await findMany([randomUUID(), ids[0]!]);

    expect(rows.map((row) => row.id)).toEqual([ids[0]]);
  });

  it('holds every row: an UPDATE of any of them waits until the transaction ends (AC-3)', async () => {
    const { ids } = await seedProjects();
    const other = await db().connect();
    try {
      await other.query("SET lock_timeout = '300ms'");

      await app.unitOfWork.run(async (tx) => {
        await app.projects.findManyForShare(ids, tx);
        for (const id of ids) {
          await expect(
            other.query(
              'UPDATE app.projects SET version = version + 1 WHERE id = $1',
              [id],
            ),
          ).rejects.toMatchObject({ code: '55P03' });
        }
      });

      await other.query(
        'UPDATE app.projects SET version = version + 1 WHERE id = $1',
        [ids[0]],
      );
    } finally {
      other.release(true);
    }
  });
});
