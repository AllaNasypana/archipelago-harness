import type { TransactionContext } from '../../../common/unit-of-work.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { waitsForLock } from '../../../../test/support/goal-status-race.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from '../../../../test/support/projects-test-module.js';
import { answersRowsOf } from '../../../../test/support/reflection-answers-fixtures.js';
import {
  finalizeWeek,
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import {
  WeekCalendar,
  WeekFinalizedError,
  WeekLock,
} from '../../weeks/contracts/index.js';
import { PrismaTimeZoneHistoryRepository } from '../../weeks/infrastructure/prisma-time-zone-history-repository.js';
import { PrismaWeekRepository } from '../../weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import { StaleAnswersWriteError } from '../domain/errors.js';
import { PrismaReflectionAnswersRepository } from '../infrastructure/prisma-reflection-answers-repository.js';
import { ReviewableWeek } from './reviewable-week.js';
import { SaveWeekAnswers } from './save-week-answers.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const PAST = '2026-03-09';

/**
 * Records that a write was reached. With `pauses`, it returns from the write only after
 * `proceed()`, so the transaction stays open with its row written.
 */
class WatchedAnswers extends PrismaReflectionAnswersRepository {
  hasEntered = false;
  readonly written: Promise<void>;
  private markWritten!: () => void;
  private release!: () => void;
  private readonly released: Promise<void>;

  constructor(private readonly pauses = false) {
    super();
    this.written = new Promise((resolve) => (this.markWritten = resolve));
    this.released = new Promise((resolve) => (this.release = resolve));
  }

  proceed() {
    this.release();
  }

  private async watch<T>(write: () => Promise<T>): Promise<T> {
    this.hasEntered = true;
    const result = await write();
    this.markWritten();
    if (this.pauses) await this.released;
    return result;
  }

  override insertFirst(
    input: Parameters<PrismaReflectionAnswersRepository['insertFirst']>[0],
    tx: TransactionContext,
  ) {
    return this.watch(() => super.insertFirst(input, tx));
  }

  override update(
    input: Parameters<PrismaReflectionAnswersRepository['update']>[0],
    tx: TransactionContext,
  ) {
    return this.watch(() => super.update(input, tx));
  }
}

const answersOf = (who: string) => ({
  wentWell: who + ' well',
  didNotGoAsPlanned: who + ' not',
  willChangeNextWeek: who + ' next',
});
const rowOf = (who: string, version: number) => ({
  week_start: PAST,
  went_well: who + ' well',
  did_not_go_as_planned: who + ' not',
  will_change_next_week: who + ' next',
  version,
});

describe('SaveWeekAnswers against a concurrent save and finalization (int race, US-08-06-api AC-3, AC-5)', () => {
  let app: ProjectsTestApp;

  beforeEach(async () => {
    app = await compileProjectsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  const save = (
    userId: string,
    who: string,
    version: number,
    answers = new WatchedAnswers(),
  ) => {
    const calendar = new WeekCalendar(
      new FakeClock(NOW),
      new PrismaTimeZoneHistoryRepository(),
    );
    return new SaveWeekAnswers(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      new ReviewableWeek(calendar),
      new WeekLock(new PrismaWeekRepository()),
      answers,
    ).execute({ userId, week: PAST, version, answers: answersOf(who) });
  };

  /** Settled state of a promise, and its value or reason. */
  function track(promise: Promise<unknown>) {
    const state = { settled: false, outcome: Promise.resolve<unknown>(null) };
    state.outcome = promise.then(
      (value) => ((state.settled = true), value),
      (reason: unknown) => ((state.settled = true), reason),
    );
    return state;
  }

  /** A first save held open after its write; rejects when the save fails before that. */
  async function heldSave(userId: string, version: number) {
    const answers = new WatchedAnswers(true);
    const saving = save(userId, 'first', version, answers);
    saving.catch(() => undefined);
    await Promise.race([answers.written, saving]);
    return { answers, saving };
  }

  async function expectWaiting(rival: { settled: boolean }) {
    const waiting = await waitsForLock(0, () => rival.settled);
    expect(rival.settled, 'the rival must not end first').toBe(false);
    expect(waiting, 'the rival must wait for a lock').toBe(true);
  }

  it('two first saves with the week row there: the second waits at the insert, then is stale (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    await insertWeek(user.workspaceId, PAST);
    const first = await heldSave(user.id, 0);
    const answers = new WatchedAnswers();
    const second = track(save(user.id, 'second', 0, answers));
    try {
      await expectWaiting(second);
      expect(answers.hasEntered).toBe(true);
    } finally {
      first.answers.proceed();
    }

    await expect(first.saving).resolves.toMatchObject({ version: 1 });
    expect(await second.outcome).toBeInstanceOf(StaleAnswersWriteError);
    expect(await answersRowsOf(user.workspaceId)).toEqual([rowOf('first', 1)]);
  }, 20_000);

  it('two first saves without a week row: the second waits before the insert, then is stale (AC-3)', async () => {
    const user = await createUserWithWorkspace();
    const first = await heldSave(user.id, 0);
    const answers = new WatchedAnswers();
    const second = track(save(user.id, 'second', 0, answers));
    try {
      await expectWaiting(second);
      expect(answers.hasEntered).toBe(false);
    } finally {
      first.answers.proceed();
    }

    await expect(first.saving).resolves.toMatchObject({ version: 1 });
    expect(await second.outcome).toBeInstanceOf(StaleAnswersWriteError);
    expect(await weekRowsOf(user.workspaceId)).toEqual([
      { week_start: PAST, finalized: false },
    ]);
    expect(await answersRowsOf(user.workspaceId)).toEqual([rowOf('first', 1)]);
  }, 20_000);

  it('two saves of one version: the second waits for the row, then is stale (AC-3, ADR-012)', async () => {
    const user = await createUserWithWorkspace();
    await save(user.id, 'seed', 0);
    const first = await heldSave(user.id, 1);
    const second = track(save(user.id, 'second', 1));
    try {
      await expectWaiting(second);
    } finally {
      first.answers.proceed();
    }

    await expect(first.saving).resolves.toMatchObject({ version: 2 });
    expect(await second.outcome).toBeInstanceOf(StaleAnswersWriteError);
    expect(await answersRowsOf(user.workspaceId)).toEqual([rowOf('first', 2)]);
  }, 20_000);

  it('a save that holds the week lock makes the finalization wait, and both commit (AC-5)', async () => {
    const user = await createUserWithWorkspace();
    await insertWeek(user.workspaceId, PAST);
    const first = await heldSave(user.id, 0);
    const finalization = track(finalizeWeek(user.workspaceId, PAST));
    try {
      await expectWaiting(finalization);
    } finally {
      first.answers.proceed();
    }

    await expect(first.saving).resolves.toMatchObject({ version: 1 });
    expect(await finalization.outcome).toBeUndefined();
    expect(await weekRowsOf(user.workspaceId)).toEqual([
      { week_start: PAST, finalized: true },
    ]);
    expect(await answersRowsOf(user.workspaceId)).toEqual([rowOf('first', 1)]);
  }, 20_000);

  it('a save that waits for an uncommitted finalization is WeekFinalizedError and stores nothing (AC-5)', async () => {
    const user = await createUserWithWorkspace();
    await insertWeek(user.workspaceId, PAST);
    const holder = await db().connect();
    let committed = false;
    try {
      await holder.query('BEGIN');
      await holder.query(
        'UPDATE app.weeks SET finalized_at = now() WHERE workspace_id = $1 AND week_start = $2::date',
        [user.workspaceId, PAST],
      );
      const { rows } = await holder.query<{ pid: number }>(
        'SELECT pg_backend_pid() AS pid',
      );
      const saving = track(save(user.id, 'late', 0));

      const waiting = await waitsForLock(rows[0]!.pid, () => saving.settled);
      expect(waiting, 'the save must wait for the finalization').toBe(true);
      await holder.query('COMMIT');
      committed = true;

      expect(await saving.outcome).toBeInstanceOf(WeekFinalizedError);
      expect(await answersRowsOf(user.workspaceId)).toEqual([]);
    } finally {
      if (!committed) await holder.query('ROLLBACK');
      holder.release();
    }
  }, 20_000);
});
