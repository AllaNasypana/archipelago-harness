import { randomUUID } from 'node:crypto';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { parseGoalCursor, type GoalCursor } from './goal-cursor.js';
import type { GoalDetailsView } from './goal-repository.js';
import { MembershipMissingError } from '../../workspaces/contracts/index.js';

describe('ListGoals (int, US-03-04-api AC-4, AC-5)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const list = (
    userId: string,
    overrides: Partial<
      Parameters<GoalsTestApp['listGoals']['execute']>[0]
    > = {},
  ) =>
    app.listGoals.execute({
      userId,
      view: 'active',
      status: null,
      projectId: null,
      priority: null,
      limit: 100,
      after: null,
      ...overrides,
    });

  async function seed() {
    const user = await createUserWithWorkspace();
    const live = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const old = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old plan',
      nameKey: 'old-plan',
      priority: 2,
      archived: true,
    });
    for (const [n, projectId] of [live, old, live, old, live].entries()) {
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name: `Goal ${n}`,
        nameKey: `goal-${n}`,
        priority: 1,
      });
    }
    return { ...user, live, old };
  }

  it("answers each Goal with its Project's current name and archived state (AC-4)", async () => {
    const user = await seed();

    const page = await list(user.id);

    expect(page.nextCursor).toBeNull();
    expect(page.items.map((item) => [item.name, item.project])).toEqual([
      ['Goal 0', { id: user.live, name: 'Health', archived: false }],
      ['Goal 1', { id: user.old, name: 'Old plan', archived: true }],
      ['Goal 2', { id: user.live, name: 'Health', archived: false }],
      ['Goal 3', { id: user.old, name: 'Old plan', archived: true }],
      ['Goal 4', { id: user.live, name: 'Health', archived: false }],
    ]);
    expect(page.items[0]).toMatchObject({ version: 1, archived: false });
  });

  it('follows nextCursor to null with no gap or repeat (AC-3, AC-4)', async () => {
    const user = await seed();
    const seen: GoalDetailsView[] = [];
    let after: GoalCursor | null = null;

    for (let guard = 0; guard < 10; guard++) {
      const page = await list(user.id, { limit: 2, after });
      expect(page.items.length).toBeLessThanOrEqual(2);
      seen.push(...page.items);
      if (page.nextCursor === null) break;
      after = parseGoalCursor(page.nextCursor);
      expect(after).not.toBeNull();
    }

    expect(seen.map((item) => item.name)).toEqual([
      'Goal 0',
      'Goal 1',
      'Goal 2',
      'Goal 3',
      'Goal 4',
    ]);
    expect(seen.every((item) => item.project.name.length > 0)).toBe(true);
  });

  it("never lists another Workspace's Goals and answers an empty page for its Project (AC-5)", async () => {
    const owner = await seed();
    const caller = await createUserWithWorkspace();

    await expect(list(caller.id, { view: 'all' })).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
    await expect(
      list(caller.id, { view: 'all', projectId: owner.live }),
    ).resolves.toEqual({ items: [], nextCursor: null });
    await expect(list(caller.id, { projectId: randomUUID() })).resolves.toEqual(
      { items: [], nextCursor: null },
    );
  });

  it('rejects a user without a Workspace membership (AC-5)', async () => {
    await expect(list(randomUUID())).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
  });
});
