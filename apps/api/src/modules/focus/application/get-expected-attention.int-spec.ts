import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  planRowsOf,
  seedGoals,
} from '../../../../test/support/weekly-plan-fixtures.js';
import { WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import { GetExpectedAttention } from './get-expected-attention.js';
import { PlanningRange } from './planning-range.js';
import { WeeklyPlanAssembler } from './weekly-plan-assembler.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const WEEK = '2026-03-16';

describe('GetExpectedAttention (int, US-06-05-api AC-2, AC-3, AC-5)', () => {
  let app: GoalsTestApp;
  let useCase: GetExpectedAttention;
  let confirmFirstPlan: ConfirmFirstPlan;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    const clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
    useCase = new GetExpectedAttention(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      app.goalReferences,
    );
    confirmFirstPlan = new ConfirmFirstPlan(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      app.goalReferences,
      new WeekLock(new PrismaWeekRepository()),
      new PrismaWeeklyPlanRepository(),
      clock,
      new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
      app.weekCalendar,
      new PlanningRange(app.weekCalendar),
    );
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  });

  afterEach(async () => {
    warn.mockRestore();
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function project(workspaceId: string, name: string, priority: number) {
    return insertProject({
      workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority,
    });
  }
  const goalOf = (
    workspaceId: string,
    projectId: string,
    name: string,
    priority: number,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId,
      projectId,
      name,
      nameKey: name.toLowerCase(),
      priority,
      ...options,
    });

  it('counts a Goal of an archived Project, an archived Goal and a Completed Goal with their own priorities (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const old = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Old',
      nameKey: 'old',
      priority: 1,
      archived: true,
    });
    const live = await project(user.workspaceId, 'Live', 2);
    const third = await project(user.workspaceId, 'Third', 3);
    const underOld = await goalOf(user.workspaceId, old, 'Legacy', 1);
    const archived = await goalOf(user.workspaceId, live, 'Gone', 3, {
      archived: true,
    });
    const completed = await goalOf(user.workspaceId, third, 'Done', 2, {
      status: 'completed',
      progress: 100,
    });

    const result = await useCase.execute({
      userId: user.id,
      goalIds: [underOld, archived, completed],
    });

    expect(result).toEqual([
      { goalId: underOld, expectedAttention: 50 },
      { goalId: archived, expectedAttention: 23 },
      { goalId: completed, expectedAttention: 27 },
    ]);
  });

  it('answers 100 for one Goal and follows the request order for equal Goals (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 3);
    const [a, b, c] = goalIds as [string, string, string];

    await expect(
      useCase.execute({ userId: user.id, goalIds: [b] }),
    ).resolves.toEqual([{ goalId: b, expectedAttention: 100 }]);
    await expect(
      useCase.execute({ userId: user.id, goalIds: [c, a, b] }),
    ).resolves.toEqual([
      { goalId: c, expectedAttention: 34 },
      { goalId: a, expectedAttention: 33 },
      { goalId: b, expectedAttention: 33 },
    ]);
  });

  it('uses the current priorities after a plan was confirmed and leaves every plan row as it was (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds, projectId } = await seedGoals(user.workspaceId, 2);
    const [a, b] = goalIds as [string, string];
    await confirmFirstPlan.execute({
      userId: user.id,
      week: WEEK,
      goals: [
        { goalId: a, plannedAttention: 60 },
        { goalId: b, plannedAttention: 40 },
      ],
    });
    const before = await planRowsOf(user.workspaceId);
    expect(before.versions).toHaveLength(1);
    await expect(
      useCase.execute({ userId: user.id, goalIds: [a, b] }),
    ).resolves.toEqual([
      { goalId: a, expectedAttention: 50 },
      { goalId: b, expectedAttention: 50 },
    ]);

    await db().query(`UPDATE app.projects SET priority = 3 WHERE id = $1`, [
      projectId,
    ]);
    await db().query(`UPDATE app.goals SET priority = 1 WHERE id = $1`, [a]);

    await expect(
      useCase.execute({ userId: user.id, goalIds: [a, b] }),
    ).resolves.toEqual([
      { goalId: a, expectedAttention: 58 },
      { goalId: b, expectedAttention: 42 },
    ]);
    expect(await planRowsOf(user.workspaceId)).toEqual(before);
  });

  it('answers goal not found for an unknown Goal and reads no priority (AC-5)', async () => {
    const user = await createUserWithWorkspace();
    const { goalIds } = await seedGoals(user.workspaceId, 1);

    await expect(
      useCase.execute({
        userId: user.id,
        goalIds: [goalIds[0]!, randomUUID()],
      }),
    ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(warn).not.toHaveBeenCalled();
  });

  it('refuses a Goal of another Workspace, warns once and gives no recommendation (AC-5, ADR-011)', async () => {
    const user = await createUserWithWorkspace();
    const stranger = await createUserWithWorkspace();
    const own = await seedGoals(user.workspaceId, 1);
    const theirs = await seedGoals(stranger.workspaceId, 1);

    await expect(
      useCase.execute({
        userId: user.id,
        goalIds: [own.goalIds[0]!, theirs.goalIds[0]!],
      }),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toBe('workspace resource access refused');
    expect(warn.mock.calls[0]![1]).toEqual({
      userId: user.id,
      resourceType: 'goal',
      resourceId: theirs.goalIds[0],
    });
  });
});
