import type { TransactionContext } from '../../../common/unit-of-work.js';
import { WeekFinalizedError } from '../domain/errors.js';
import { WeekLock } from './week-lock.js';
import { WeekRepository } from './week-repository.js';

const TX: TransactionContext = { kind: 'transaction' };

class FakeWeekRepository extends WeekRepository {
  readonly calls: {
    workspaceId: string;
    weekStarts: string[];
    tx: TransactionContext;
  }[] = [];
  constructor(private readonly finalized: ReadonlySet<string> = new Set()) {
    super();
  }

  lockForFinalization(): Promise<Date | null> {
    return Promise.reject(new Error('unused'));
  }

  markFinalized(): Promise<void> {
    return Promise.reject(new Error('unused'));
  }

  finalizedAmong(): Promise<{ weekStart: string; finalizedAt: Date }[]> {
    return Promise.reject(new Error('unused'));
  }

  lockShared(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalized: boolean }[]> {
    this.calls.push({ workspaceId, weekStarts: [...weekStarts], tx });
    return Promise.resolve(
      weekStarts.map((weekStart) => ({
        weekStart,
        finalized: this.finalized.has(weekStart),
      })),
    );
  }
}

const caught = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  );

describe('WeekLock.assertOpen (US-04-01-api AC-2, AC-3, AC-7)', () => {
  it('locks the weeks sorted ascending and unique, in the caller transaction (AC-2)', async () => {
    const repo = new FakeWeekRepository();

    await new WeekLock(repo).assertOpen(
      'ws-1',
      ['2026-03-23', '2026-03-09', '2026-03-23', '2026-03-16'],
      TX,
    );

    expect(repo.calls).toEqual([
      {
        workspaceId: 'ws-1',
        weekStarts: ['2026-03-09', '2026-03-16', '2026-03-23'],
        tx: TX,
      },
    ]);
  });

  it('does not depend on the input order (AC-2)', async () => {
    const a = new FakeWeekRepository();
    const b = new FakeWeekRepository();

    await new WeekLock(a).assertOpen('ws-1', ['2026-03-09', '2026-03-16'], TX);
    await new WeekLock(b).assertOpen('ws-1', ['2026-03-16', '2026-03-09'], TX);

    expect(a.calls[0]!.weekStarts).toEqual(b.calls[0]!.weekStarts);
  });

  it('is a no-op for an empty list (AC-2)', async () => {
    const repo = new FakeWeekRepository();

    await expect(
      new WeekLock(repo).assertOpen('ws-1', [], TX),
    ).resolves.toBeUndefined();
    expect(repo.calls).toEqual([]);
  });

  it('resolves when no week is finalized (AC-2)', async () => {
    const repo = new FakeWeekRepository();

    await expect(
      new WeekLock(repo).assertOpen('ws-1', ['2026-03-16'], TX),
    ).resolves.toBeUndefined();
  });

  it('throws WeekFinalizedError for a finalized week alone (AC-3)', async () => {
    const repo = new FakeWeekRepository(new Set(['2026-03-16']));

    const error = await caught(
      new WeekLock(repo).assertOpen('ws-1', ['2026-03-16'], TX),
    );

    expect(error).toBeInstanceOf(WeekFinalizedError);
    expect(error).toMatchObject({
      code: 'week_finalized',
      weekStart: '2026-03-16',
    });
  });

  it('throws for a finalized week among open ones (AC-3)', async () => {
    const repo = new FakeWeekRepository(new Set(['2026-03-16']));

    const error = await caught(
      new WeekLock(repo).assertOpen(
        'ws-1',
        ['2026-03-23', '2026-03-16', '2026-03-09'],
        TX,
      ),
    );

    expect(error).toMatchObject({ weekStart: '2026-03-16' });
  });

  it('reports the lowest finalized week, after locking every week first (AC-3)', async () => {
    const repo = new FakeWeekRepository(new Set(['2026-03-23', '2026-03-09']));

    const error = await caught(
      new WeekLock(repo).assertOpen(
        'ws-1',
        ['2026-03-23', '2026-03-16', '2026-03-09'],
        TX,
      ),
    );

    expect(error).toMatchObject({ weekStart: '2026-03-09' });
    expect(repo.calls).toHaveLength(1);
    expect(repo.calls[0]!.weekStarts).toEqual([
      '2026-03-09',
      '2026-03-16',
      '2026-03-23',
    ]);
  });

  it.each(['2026-03-17', '2026-02-30', '2026-3-16', 'x', ''])(
    'rejects %j with a RangeError before the repository (AC-7)',
    async (weekStart) => {
      const repo = new FakeWeekRepository();

      const error = await caught(
        new WeekLock(repo).assertOpen('ws-1', ['2026-03-16', weekStart], TX),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(WeekFinalizedError);
      expect(repo.calls).toEqual([]);
    },
  );
});
