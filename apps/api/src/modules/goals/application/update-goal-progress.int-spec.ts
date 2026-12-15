import { randomUUID } from 'node:crypto';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  goalRowsOf,
  insertGoal,
  progressEventsOf,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { weekRowsOf } from '../../../../test/support/week-fixtures.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { WeekLock } from '../../weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { GoalStaleWriteError } from '../domain/errors.js';
import { PrismaGoalRepository } from '../infrastructure/prisma-goal-repository.js';
import { UpdateGoalProgress } from './update-goal-progress.js';

// A Wednesday; its Monday in the UTC Workspace is 2026-01-05.
const NOW = new Date('2026-01-07T09:30:00.123Z');
const MONDAY = '2026-01-05';

describe('UpdateGoalProgress (int, US-05-02-api AC-4, AC-5, AC-6, AC-7)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule({ clock: new FakeClock(NOW) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const build = (goals: PrismaGoalRepository = app.goals) =>
    new UpdateGoalProgress(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      app.projectReferences,
      app.weekCalendar,
      new WeekLock(new PrismaWeekRepository()),
      new FakeClock(NOW),
    );

  async function seed() {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 40,
    });
    return { ...user, projectId, goalId };
  }

  const commandOf = (
    seeded: { id: string; goalId: string },
    overrides: object = {},
  ) => ({
    userId: seeded.id,
    goalId: seeded.goalId,
    progress: 60,
    note: 'After the run' as string | null,
    version: 1,
    ...overrides,
  });

  it('writes the Goal and one Event, and the week row of the instant exists afterwards (AC-7)', async () => {
    const seeded = await seed();

    const result = await build().execute(commandOf(seeded));

    expect(result).toMatchObject({ progress: 60, version: 2 });
    expect(await weekRowsOf(seeded.workspaceId)).toEqual([
      { week_start: MONDAY, finalized: false },
    ]);
    expect(await progressEventsOf(seeded.goalId)).toEqual([
      {
        previous_progress: 40,
        new_progress: 60,
        note: 'After the run',
        occurred_at: NOW,
        workspace_id: seeded.workspaceId,
      },
    ]);
  });

  it('rethrows an Event insert failure after the Goal row was written: the row deep-equals its snapshot, no Event, no week row (AC-6)', async () => {
    const seeded = await seed();
    const before = await goalRowsOf(seeded.projectId);
    const failure = new Error('insert failed');
    const failing = Object.assign(new PrismaGoalRepository(), {
      appendProgressEvent: () => Promise.reject(failure),
    });

    await expect(build(failing).execute(commandOf(seeded))).rejects.toBe(
      failure,
    );

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    expect(await progressEventsOf(seeded.goalId)).toEqual([]);
    expect(await weekRowsOf(seeded.workspaceId)).toEqual([]);
  });

  it('two saves with the same version: one succeeds, the other fails with GoalStaleWriteError, one Event, version + 1 (AC-4, NFR-003)', async () => {
    const seeded = await seed();

    const outcomes = await Promise.allSettled([
      build().execute(commandOf(seeded, { progress: 60, note: 'First' })),
      build().execute(commandOf(seeded, { progress: 70, note: 'Second' })),
    ]);

    const fulfilled = outcomes.filter((entry) => entry.status === 'fulfilled');
    const rejected = outcomes.filter((entry) => entry.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.reason).toBeInstanceOf(GoalStaleWriteError);
    const winner = fulfilled[0]!.value;
    const [row] = await goalRowsOf(seeded.projectId);
    expect(row).toMatchObject({ version: 2, progress: winner.progress });
    const events = await progressEventsOf(seeded.goalId);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      previous_progress: 40,
      new_progress: winner.progress,
    });
  }, 20_000);

  it('answers WorkspaceResourceNotFoundError("goal") for an unknown Goal and writes no week row (AC-5)', async () => {
    const seeded = await seed();

    const error = await build()
      .execute(commandOf(seeded, { goalId: randomUUID() }))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(await weekRowsOf(seeded.workspaceId)).toEqual([]);
    expect(await progressEventsOf(seeded.goalId)).toEqual([]);
  });

  it('answers WorkspaceAccessDeniedError for a Goal of another Workspace, changes nothing and writes no week row (AC-5)', async () => {
    const seeded = await seed();
    const caller = await createUserWithWorkspace();
    const before = await goalRowsOf(seeded.projectId);

    await expect(
      build().execute(commandOf({ id: caller.id, goalId: seeded.goalId })),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

    expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    expect(await progressEventsOf(seeded.goalId)).toEqual([]);
    expect(await weekRowsOf(seeded.workspaceId)).toEqual([]);
    expect(await weekRowsOf(caller.workspaceId)).toEqual([]);
  });
});
