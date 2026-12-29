import { randomUUID } from 'node:crypto';
import {
  compileAnalyticsTestModule,
  type AnalyticsTestApp,
} from '../../../test/support/analytics-test-module.js';
import {
  contributionFullRowsOf,
  insertContribution,
} from '../../../test/support/contribution-fixtures.js';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  goalRowsOf,
  insertGoal,
  progressEventFullRowsOf,
} from '../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../test/support/identity-fixtures.js';
import {
  expectWaiting,
  holdAfter,
  track,
} from '../../../test/support/lock-wait.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../test/support/project-fixtures.js';
import {
  answersRowsOf,
  insertAnswers,
} from '../../../test/support/reflection-answers-fixtures.js';
import { weekFinalizationOf } from '../../../test/support/week-finalization-test-module.js';
import { weekTimesOf } from '../../../test/support/week-fixtures.js';
import { WeekReviewChangedError } from '../../modules/reflections/contracts/index.js';
import { PrismaReflectionAnswersRepository } from '../../modules/reflections/infrastructure/prisma-reflection-answers-repository.js';
import { WeekFinalizedError } from '../../modules/weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../modules/weeks/infrastructure/prisma-week-repository.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const BEFORE_END = new Date('2026-03-15T23:59:00.000Z');
const AFTER_END = new Date('2026-03-16T00:01:00.000Z');
const PAST = '2026-03-09';
const IN_PAST = '2026-03-10';
const LATER_IN_PAST = '2026-03-12';
const IN_OLDER = '2026-03-03';

interface Seeded {
  userId: string;
  workspaceId: string;
  projectId: string;
  goalId: string;
  /** A Contribution of the week PAST. */
  inside: string;
  /** A Contribution of the week before it. */
  outside: string;
}

describe('FinalizeWeek against concurrent writers (int, US-08-09-api AC-3, AC-4, AC-5)', () => {
  let app: AnalyticsTestApp;
  let writersClock: FakeClock;

  beforeEach(async () => {
    writersClock = new FakeClock(NOW);
    app = await compileAnalyticsTestModule({ clock: writersClock });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(): Promise<Seeded> {
    const { id: userId, workspaceId } = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 20,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const inside = await insertContribution({
      workspaceId,
      goalId,
      date: IN_PAST,
    });
    const outside = await insertContribution({
      workspaceId,
      goalId,
      date: IN_OLDER,
    });
    return { userId, workspaceId, projectId, goalId, inside, outside };
  }

  const finalizedWeeks = async (workspaceId: string) =>
    (await weekTimesOf(workspaceId))
      .filter((row) => row.finalized_at !== null)
      .map((row) => row.week_start);

  const edit = (
    seeded: Seeded,
    contributionId: string,
    date: string,
    durationMinutes = 30,
  ) =>
    app.updateContribution.execute({
      userId: seeded.userId,
      contributionId,
      date,
      durationMinutes,
      note: null,
      version: 1,
    });

  const CHANGES: [
    string,
    'create' | 'update' | 'delete',
    (seeded: Seeded) => Promise<unknown>,
  ][] = [
    [
      'a Contribution is added',
      'create',
      (seeded) =>
        app.createContribution.execute({
          userId: seeded.userId,
          goalId: seeded.goalId,
          date: LATER_IN_PAST,
          durationMinutes: 20,
          note: null,
          requestId: randomUUID(),
        }),
    ],
    [
      'a Contribution is deleted',
      'delete',
      (seeded) =>
        app.deleteContribution.execute({
          userId: seeded.userId,
          contributionId: seeded.inside,
        }),
    ],
    [
      'the date of a Contribution changes within the week',
      'update',
      (seeded) => edit(seeded, seeded.inside, LATER_IN_PAST),
    ],
    [
      'the duration of a Contribution changes',
      'update',
      (seeded) => edit(seeded, seeded.inside, IN_PAST, 45),
    ],
    [
      'a Contribution moves into the week',
      'update',
      (seeded) => edit(seeded, seeded.outside, LATER_IN_PAST),
    ],
    [
      'a Contribution moves out of the week',
      'update',
      (seeded) => edit(seeded, seeded.inside, IN_OLDER),
    ],
  ];

  it.each(CHANGES)(
    'refuses Finalize when %s first (AC-3)',
    async (_name, method, change) => {
      const seeded = await seed();
      const finalization = weekFinalizationOf(app, {
        clock: new FakeClock(NOW),
      });
      const confirmation = await finalization.confirmationOf(
        seeded.userId,
        PAST,
      );
      const before = await contributionFullRowsOf(seeded.workspaceId);
      const held = holdAfter(app.contributions, method);
      const writing = change(seeded);
      writing.catch(() => undefined);
      await Promise.race([held.written, writing]);
      const finalizing = track(
        finalization.finalizeWeek.execute({
          userId: seeded.userId,
          week: PAST,
          confirmation,
        }),
      );
      try {
        await expectWaiting(finalizing);
      } finally {
        held.proceed();
      }

      await writing;
      expect(await finalizing.outcome).toBeInstanceOf(WeekReviewChangedError);
      expect(await contributionFullRowsOf(seeded.workspaceId)).not.toEqual(
        before,
      );
      expect(await finalizedWeeks(seeded.workspaceId)).toEqual([]);
    },
    20_000,
  );

  it.each(CHANGES)(
    'refuses the change when %s while Finalize holds the week (AC-3)',
    async (_name, _method, change) => {
      const seeded = await seed();
      const weeks = new PrismaWeekRepository();
      const finalization = weekFinalizationOf(app, {
        clock: new FakeClock(NOW),
        weeks,
      });
      const confirmation = await finalization.confirmationOf(
        seeded.userId,
        PAST,
      );
      const before = await contributionFullRowsOf(seeded.workspaceId);
      const held = holdAfter(weeks, 'markFinalized');
      const finalizing = finalization.finalizeWeek.execute({
        userId: seeded.userId,
        week: PAST,
        confirmation,
      });
      finalizing.catch(() => undefined);
      await Promise.race([held.written, finalizing]);
      const writing = track(change(seeded));
      try {
        await expectWaiting(writing);
      } finally {
        held.proceed();
      }

      await expect(finalizing).resolves.toMatchObject({ status: 'finalized' });
      expect(await writing.outcome).toBeInstanceOf(WeekFinalizedError);
      expect(await contributionFullRowsOf(seeded.workspaceId)).toEqual(before);
      expect(await finalizedWeeks(seeded.workspaceId)).toEqual([PAST]);
    },
    20_000,
  );

  const updateProgress = (seeded: Seeded) =>
    app.updateGoalProgress.execute({
      userId: seeded.userId,
      goalId: seeded.goalId,
      progress: 50,
      note: null,
      version: 1,
    });

  it('refuses Finalize after the end of the week when a progress update begun before it commits first (AC-4)', async () => {
    const seeded = await seed();
    writersClock.set(BEFORE_END);
    const finalization = weekFinalizationOf(app, {
      clock: new FakeClock(AFTER_END),
    });
    const held = holdAfter(app.goals, 'appendProgressEvent');
    const writing = updateProgress(seeded);
    writing.catch(() => undefined);
    await Promise.race([held.written, writing]);
    let finalizing: ReturnType<typeof track>;
    try {
      // Read after the end of the week, before the update commits.
      const confirmation = await finalization.confirmationOf(
        seeded.userId,
        PAST,
      );
      finalizing = track(
        finalization.finalizeWeek.execute({
          userId: seeded.userId,
          week: PAST,
          confirmation,
        }),
      );
      await expectWaiting(finalizing);
    } finally {
      held.proceed();
    }

    await writing;
    expect(await finalizing.outcome).toBeInstanceOf(WeekReviewChangedError);
    expect(await goalRowsOf(seeded.projectId)).toMatchObject([
      { progress: 50 },
    ]);
    expect(await progressEventFullRowsOf(seeded.workspaceId)).toMatchObject([
      { previous_progress: 20, new_progress: 50, occurred_at: BEFORE_END },
    ]);
    expect(await finalizedWeeks(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  it('refuses a progress update of the week while Finalize holds it (AC-4)', async () => {
    const seeded = await seed();
    writersClock.set(BEFORE_END);
    const weeks = new PrismaWeekRepository();
    const finalization = weekFinalizationOf(app, {
      clock: new FakeClock(AFTER_END),
      weeks,
    });
    const confirmation = await finalization.confirmationOf(seeded.userId, PAST);
    const goal = await goalRowsOf(seeded.projectId);
    const held = holdAfter(weeks, 'markFinalized');
    const finalizing = finalization.finalizeWeek.execute({
      userId: seeded.userId,
      week: PAST,
      confirmation,
    });
    finalizing.catch(() => undefined);
    await Promise.race([held.written, finalizing]);
    const writing = track(updateProgress(seeded));
    try {
      await expectWaiting(writing);
    } finally {
      held.proceed();
    }

    await expect(finalizing).resolves.toMatchObject({ status: 'finalized' });
    expect(await writing.outcome).toBeInstanceOf(WeekFinalizedError);
    expect(await goalRowsOf(seeded.projectId)).toEqual(goal);
    expect(await progressEventFullRowsOf(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  const save = (
    finalization: ReturnType<typeof weekFinalizationOf>,
    seeded: Seeded,
  ) =>
    finalization.saveWeekAnswers.execute({
      userId: seeded.userId,
      week: PAST,
      version: 1,
      answers: {
        wentWell: 'Late',
        didNotGoAsPlanned: '',
        willChangeNextWeek: '',
      },
    });

  it('refuses Finalize when a save of the answers commits first (AC-5)', async () => {
    const seeded = await seed();
    await insertAnswers({ workspaceId: seeded.workspaceId, weekStart: PAST });
    const answers = new PrismaReflectionAnswersRepository();
    const finalization = weekFinalizationOf(app, {
      clock: new FakeClock(NOW),
      answers,
    });
    const confirmation = await finalization.confirmationOf(seeded.userId, PAST);
    const held = holdAfter(answers, 'update');
    const writing = save(finalization, seeded);
    writing.catch(() => undefined);
    await Promise.race([held.written, writing]);
    const finalizing = track(
      finalization.finalizeWeek.execute({
        userId: seeded.userId,
        week: PAST,
        confirmation,
      }),
    );
    try {
      await expectWaiting(finalizing);
    } finally {
      held.proceed();
    }

    await writing;
    expect(await finalizing.outcome).toBeInstanceOf(WeekReviewChangedError);
    expect(await answersRowsOf(seeded.workspaceId)).toMatchObject([
      { went_well: 'Late', version: 2 },
    ]);
    expect(await finalizedWeeks(seeded.workspaceId)).toEqual([]);
  }, 20_000);

  it('keeps the confirmed answers when a save arrives while Finalize holds the week (AC-5)', async () => {
    const seeded = await seed();
    await insertAnswers({ workspaceId: seeded.workspaceId, weekStart: PAST });
    const weeks = new PrismaWeekRepository();
    const finalization = weekFinalizationOf(app, {
      clock: new FakeClock(NOW),
      weeks,
    });
    const confirmation = await finalization.confirmationOf(seeded.userId, PAST);
    const before = await answersRowsOf(seeded.workspaceId);
    const held = holdAfter(weeks, 'markFinalized');
    const finalizing = finalization.finalizeWeek.execute({
      userId: seeded.userId,
      week: PAST,
      confirmation,
    });
    finalizing.catch(() => undefined);
    await Promise.race([held.written, finalizing]);
    const writing = track(save(finalization, seeded));
    try {
      await expectWaiting(writing);
    } finally {
      held.proceed();
    }

    await expect(finalizing).resolves.toMatchObject({ status: 'finalized' });
    expect(await writing.outcome).toBeInstanceOf(WeekFinalizedError);
    expect(await answersRowsOf(seeded.workspaceId)).toEqual(before);
  }, 20_000);

  /** The names and states the finalized review shows for its Goals. */
  const shownGoals = async (
    finalization: ReturnType<typeof weekFinalizationOf>,
    userId: string,
  ) => {
    const review = await finalization.reviewOf(userId, PAST);
    return review.attention.goals.map(({ name, archived, project }) => ({
      name,
      archived,
      projectArchived: project.archived,
    }));
  };

  it('keeps the compared name when a rename commits before the values are stored (US-08-10-api AC-5)', async () => {
    const seeded = await seed();
    const answers = new PrismaReflectionAnswersRepository();
    const finalization = weekFinalizationOf(app, {
      clock: new FakeClock(NOW),
      answers,
    });
    const confirmation = await finalization.confirmationOf(seeded.userId, PAST);
    // The comparison reads the review, then the answers: held between that and the keeping.
    const held = holdAfter(answers, 'find');
    const finalizing = finalization.finalizeWeek.execute({
      userId: seeded.userId,
      week: PAST,
      confirmation,
    });
    finalizing.catch(() => undefined);
    await Promise.race([held.written, finalizing]);
    try {
      await app.updateGoal.execute({
        userId: seeded.userId,
        goalId: seeded.goalId,
        name: 'Sprint',
        description: null,
        priority: 'P2',
        deadline: null,
        version: 1,
      });
    } finally {
      held.proceed();
    }

    await expect(finalizing).resolves.toMatchObject({ status: 'finalized' });
    expect(await shownGoals(finalization, seeded.userId)).toEqual([
      { name: 'Run', archived: false, projectArchived: false },
    ]);
    expect(await goalRowsOf(seeded.projectId)).toMatchObject([
      { name: 'Sprint' },
    ]);
  }, 20_000);

  it('finalizes without waiting for a running Archive of the Project and keeps the Goals not archived (US-08-10-api AC-5)', async () => {
    const seeded = await seed();
    const second = await insertGoal({
      workspaceId: seeded.workspaceId,
      projectId: seeded.projectId,
      name: 'Swim',
      nameKey: 'swim',
      priority: 2,
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
    });
    await insertContribution({
      workspaceId: seeded.workspaceId,
      goalId: second,
      date: IN_PAST,
      durationMinutes: 10,
    });
    const finalization = weekFinalizationOf(app, { clock: new FakeClock(NOW) });
    const confirmation = await finalization.confirmationOf(seeded.userId, PAST);
    // Held after the Project half: its row is updated, its Goals are not yet.
    const held = holdAfter(app.projectLifecycle, 'archive');
    const archiving = app.archiveProject.execute({
      userId: seeded.userId,
      projectId: seeded.projectId,
    });
    archiving.catch(() => undefined);
    await Promise.race([held.written, archiving]);
    const finalizing = track(
      finalization.finalizeWeek.execute({
        userId: seeded.userId,
        week: PAST,
        confirmation,
      }),
    );
    try {
      // Within the default transaction timeout, while the Archive is still held.
      await vi.waitFor(() => expect(finalizing.settled).toBe(true), 3_000);
    } finally {
      held.proceed();
    }

    expect(await finalizing.outcome).toMatchObject({ status: 'finalized' });
    await archiving;
    expect(await goalRowsOf(seeded.projectId)).toMatchObject([
      { archived_at: expect.any(Date) as unknown },
      { archived_at: expect.any(Date) as unknown },
    ]);
    const open = { archived: false, projectArchived: false };
    expect(await shownGoals(finalization, seeded.userId)).toEqual([
      { name: 'Run', ...open },
      { name: 'Swim', ...open },
    ]);
  }, 20_000);
});
