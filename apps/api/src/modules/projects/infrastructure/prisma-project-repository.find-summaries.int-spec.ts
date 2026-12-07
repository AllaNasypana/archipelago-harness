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

describe('PrismaProjectRepository.findSummaries (int, US-03-04-api AC-4)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const find = (ids: string[], workspaceId: string) =>
    app.unitOfWork.run((tx) =>
      app.projects.findSummaries(ids, workspaceId, tx),
    );

  const byId = <T extends { id: string }>(rows: T[]) =>
    [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));

  it('answers id, stored name and archived of several Projects in one call (AC-4)', async () => {
    const user = await createUserWithWorkspace();
    const live = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const old = await insertProject({
      workspaceId: user.workspaceId,
      name: "Здоров'я",
      nameKey: 'zdorovya',
      priority: 2,
      archived: true,
    });

    const rows = await find([live, old], user.workspaceId);

    expect(byId(rows)).toEqual(
      byId([
        { id: live, name: 'Health', archived: false },
        { id: old, name: "Здоров'я", archived: true },
      ]),
    );
  });

  it('excludes an ID of another Workspace and an unknown ID (AC-4, ADR-011)', async () => {
    const mine = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();
    const own = await insertProject({
      workspaceId: mine.workspaceId,
      name: 'Mine',
      nameKey: 'mine',
      priority: 1,
    });
    const foreign = await insertProject({
      workspaceId: other.workspaceId,
      name: 'Theirs',
      nameKey: 'theirs',
      priority: 1,
    });

    const rows = await find([own, foreign, randomUUID()], mine.workspaceId);

    expect(rows).toEqual([{ id: own, name: 'Mine', archived: false }]);
  });

  it('answers an empty list for no IDs (AC-4)', async () => {
    const user = await createUserWithWorkspace();

    expect(await find([], user.workspaceId)).toEqual([]);
  });

  it('answers each Project once for a repeated ID (AC-4)', async () => {
    const user = await createUserWithWorkspace();
    const id = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });

    expect(await find([id, id], user.workspaceId)).toHaveLength(1);
  });
});
