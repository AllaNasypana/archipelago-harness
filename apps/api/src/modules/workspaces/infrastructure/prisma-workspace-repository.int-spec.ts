import { randomUUID } from 'node:crypto';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';

describe('PrismaWorkspaceRepository.findWorkspaceIdOf', () => {
  let app: ProjectsTestApp;

  const find = (userId: string) =>
    app.unitOfWork.run((tx) => app.workspaces.findWorkspaceIdOf(userId, tx));

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  it("answers the Workspace id of the user's membership (AC-1)", async () => {
    const user = await createUserWithWorkspace();
    const other = await createUserWithWorkspace();

    await expect(find(user.id)).resolves.toBe(user.workspaceId);
    await expect(find(other.id)).resolves.toBe(other.workspaceId);
  });

  it('answers null for a user without a membership (AC-1)', async () => {
    await expect(find(randomUUID())).resolves.toBeNull();
  });
});
