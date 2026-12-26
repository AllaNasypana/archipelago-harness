import type { TransactionContext } from '../../common/unit-of-work.js';
import { accountRowsOf } from '../../../test/support/account-rows.js';
import { insertContribution } from '../../../test/support/contribution-fixtures.js';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../test/support/identity-fixtures.js';
import { expectWaiting, track } from '../../../test/support/lock-wait.js';
import { createUserWithWorkspace } from '../../../test/support/project-fixtures.js';
import { seedGoals } from '../../../test/support/weekly-plan-fixtures.js';
import {
  compileAnalyticsTestModule,
  type AnalyticsTestApp,
} from '../../../test/support/analytics-test-module.js';
import {
  answersRowsOf,
  insertAnswers,
} from '../../../test/support/reflection-answers-fixtures.js';
import {
  insertWeek,
  weekTimesOf,
} from '../../../test/support/week-fixtures.js';
import { ANY_CONFIRMATION } from '../../../test/support/week-e2e.js';
import { weekFinalizationOf } from '../../../test/support/week-finalization-test-module.js';
import { WeekLock } from '../../modules/weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../modules/weeks/infrastructure/prisma-week-repository.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const LATER = new Date('2026-03-18T12:05:00.456Z');
const PAST = '2026-03-09';

/**
 * The real adapter, watching the mark. With `pauses`, it returns from the mark only after
 * `proceed()`, so the transaction stays open with its row written. With `failure`, it throws
 * that error after the real write.
 */
class WatchedWeeks extends PrismaWeekRepository {
  hasMarked = false;
  readonly written: Promise<void>;
  private markWritten!: () => void;
  private release!: () => void;
  private readonly released: Promise<void>;

  constructor(
    private readonly options: { pauses?: boolean; failure?: Error } = {},
  ) {
    super();
    this.written = new Promise((resolve) => (this.markWritten = resolve));
    this.released = new Promise((resolve) => (this.release = resolve));
  }

  proceed() {
    this.release();
  }

  override async markFinalized(
    ref: { workspaceId: string; weekStart: string },
    at: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await super.markFinalized(ref, at, tx);
    this.hasMarked = true;
    this.markWritten();
    if (this.options.pauses) await this.released;
    if (this.options.failure) throw this.options.failure;
  }
}

describe('FinalizeWeek (integration, US-08-08-api AC-1, AC-4, AC-5)', () => {
  let app: AnalyticsTestApp;

  beforeEach(async () => {
    app = await compileAnalyticsTestModule({ clock: new FakeClock(NOW) });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const confirmationOf = (userId: string) =>
    weekFinalizationOf(app, { clock: new FakeClock(NOW) }).confirmationOf(
      userId,
      PAST,
    );

  const finalize = (
    userId: string,
    confirmation: { reviewVersion: string; answersVersion: number },
    clock = new FakeClock(NOW),
    weeks = new WatchedWeeks(),
  ) =>
    weekFinalizationOf(app, { clock, weeks }).finalizeWeek.execute({
      userId,
      week: PAST,
      confirmation,
    });

  const finalizedAt = (at: Date) => ({
    weekStart: PAST,
    status: 'finalized',
    finalizedAt: at,
  });

  it('stores and answers the time read once the exclusive lock is held (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    await insertWeek(user.workspaceId, PAST);
    const clock = new FakeClock(NOW);
    const confirmation = await confirmationOf(user.id);
    let rival: ReturnType<typeof track> | undefined;

    await app.unitOfWork.run(async (tx) => {
      await new WeekLock(new PrismaWeekRepository()).assertOpen(
        user.workspaceId,
        [PAST],
        tx,
      );
      rival = track(finalize(user.id, confirmation, clock));
      await expectWaiting(rival);
      clock.set(LATER);
    });

    expect(await rival!.outcome).toMatchObject(finalizedAt(LATER));
    expect(await weekTimesOf(user.workspaceId)).toEqual([
      { week_start: PAST, finalized_at: LATER },
    ]);
  }, 20_000);

  it.each([
    ['the week row there', true],
    ['no week row yet', false],
  ])(
    'gives two calls at once the first time, with %s (AC-4)',
    async (_name, seeded) => {
      const user = await createUserWithWorkspace();
      if (seeded) await insertWeek(user.workspaceId, PAST);
      const held = new WatchedWeeks({ pauses: true });
      const confirmation = await confirmationOf(user.id);
      const first = finalize(user.id, confirmation, new FakeClock(NOW), held);
      first.catch(() => undefined);
      await Promise.race([held.written, first]);
      const weeks = new WatchedWeeks();
      // Not current: after a finalization nothing is compared.
      const second = track(
        finalize(user.id, ANY_CONFIRMATION, new FakeClock(LATER), weeks),
      );
      try {
        await expectWaiting(second);
      } finally {
        held.proceed();
      }

      await expect(first).resolves.toMatchObject(finalizedAt(NOW));
      expect(await second.outcome).toMatchObject(finalizedAt(NOW));
      expect(weeks.hasMarked).toBe(false);
      expect(await weekTimesOf(user.workspaceId)).toEqual([
        { week_start: PAST, finalized_at: NOW },
      ]);
    },
    20_000,
  );

  it.each([
    ['no week row before', false],
    ['an open week row before', true],
  ])(
    'rolls a failure after the mark back and finalizes on the next call, with %s (AC-5)',
    async (_name, seeded) => {
      const user = await createUserWithWorkspace();
      if (seeded) await insertWeek(user.workspaceId, PAST);
      await insertAnswers({ workspaceId: user.workspaceId, weekStart: PAST });
      const weeksBefore = await weekTimesOf(user.workspaceId);
      const answersBefore = await answersRowsOf(user.workspaceId);
      const failure = new Error('failed after the mark');
      const confirmation = await confirmationOf(user.id);

      await expect(
        finalize(
          user.id,
          confirmation,
          new FakeClock(NOW),
          new WatchedWeeks({ failure }),
        ),
      ).rejects.toBe(failure);

      expect(await weekTimesOf(user.workspaceId)).toEqual(weeksBefore);
      expect(await answersRowsOf(user.workspaceId)).toEqual(answersBefore);
      await expect(
        finalize(user.id, confirmation, new FakeClock(LATER)),
      ).resolves.toMatchObject(finalizedAt(LATER));
    },
  );

  it('keeps nothing when a failure follows the mark, and keeps on the next call (US-08-10-api AC-6)', async () => {
    const user = await createUserWithWorkspace();
    const [goalId] = (await seedGoals(user.workspaceId, 1)).goalIds as [string];
    await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: '2026-03-10',
    });
    const keptRows = async () =>
      (await accountRowsOf(user.workspaceId)).reflection_goals ?? [];
    const failure = new Error('failed after the mark');
    const confirmation = await confirmationOf(user.id);

    await expect(
      finalize(
        user.id,
        confirmation,
        new FakeClock(NOW),
        new WatchedWeeks({ failure }),
      ),
    ).rejects.toBe(failure);

    expect(await keptRows()).toEqual([]);
    expect(await weekTimesOf(user.workspaceId)).toEqual([]);
    await expect(
      finalize(user.id, confirmation, new FakeClock(LATER)),
    ).resolves.toMatchObject(finalizedAt(LATER));
    expect(await keptRows()).toMatchObject([
      { week_start: PAST, goal_id: goalId, goal_name: 'Goal 1' },
    ]);
  });
});
