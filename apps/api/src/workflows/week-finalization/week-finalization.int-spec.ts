import type { TransactionContext } from '../../common/unit-of-work.js';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../test/support/identity-fixtures.js';
import { expectWaiting, track } from '../../../test/support/lock-wait.js';
import { createUserWithWorkspace } from '../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../test/support/projects-test-module.js';
import {
  answersRowsOf,
  insertAnswers,
} from '../../../test/support/reflection-answers-fixtures.js';
import {
  insertWeek,
  weekTimesOf,
} from '../../../test/support/week-fixtures.js';
import { ReviewableWeek } from '../../modules/reflections/application/reviewable-week.js';
import { WeekFinalization } from '../../modules/weeks/application/week-finalization.js';
import { WeekCalendar, WeekLock } from '../../modules/weeks/contracts/index.js';
import { PrismaTimeZoneHistoryRepository } from '../../modules/weeks/infrastructure/prisma-time-zone-history-repository.js';
import { PrismaWeekRepository } from '../../modules/weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../modules/workspaces/application/caller-workspace.js';
import { FinalizeWeek } from './finalize-week.js';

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
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const finalize = (
    userId: string,
    clock = new FakeClock(NOW),
    weeks = new WatchedWeeks(),
  ) => {
    const calendar = new WeekCalendar(
      clock,
      new PrismaTimeZoneHistoryRepository(),
    );
    return new FinalizeWeek(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      new ReviewableWeek(calendar),
      new WeekFinalization(weeks, clock),
    ).execute({ userId, week: PAST });
  };

  const finalizedAt = (at: Date) => ({
    weekStart: PAST,
    status: 'finalized',
    finalizedAt: at,
  });

  it('stores and answers the time read once the exclusive lock is held (AC-1)', async () => {
    const user = await createUserWithWorkspace();
    await insertWeek(user.workspaceId, PAST);
    const clock = new FakeClock(NOW);
    let rival: ReturnType<typeof track> | undefined;

    await app.unitOfWork.run(async (tx) => {
      await new WeekLock(new PrismaWeekRepository()).assertOpen(
        user.workspaceId,
        [PAST],
        tx,
      );
      rival = track(finalize(user.id, clock));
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
      const first = finalize(user.id, new FakeClock(NOW), held);
      first.catch(() => undefined);
      await Promise.race([held.written, first]);
      const weeks = new WatchedWeeks();
      const second = track(finalize(user.id, new FakeClock(LATER), weeks));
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

      await expect(
        finalize(user.id, new FakeClock(NOW), new WatchedWeeks({ failure })),
      ).rejects.toBe(failure);

      expect(await weekTimesOf(user.workspaceId)).toEqual(weeksBefore);
      expect(await answersRowsOf(user.workspaceId)).toEqual(answersBefore);
      await expect(
        finalize(user.id, new FakeClock(LATER)),
      ).resolves.toMatchObject(finalizedAt(LATER));
    },
  );
});
