import type { TransactionContext } from '../../../common/unit-of-work.js';
import { WeekRepository } from './week-repository.js';
import { WeekStatus } from './week-status.js';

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

  finalizedAmong(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalizedAt: Date }[]> {
    this.calls.push({ workspaceId, weekStarts: [...weekStarts], tx });
    return Promise.resolve(
      weekStarts
        .filter((week) => this.finalized.has(week))
        .map((weekStart) => ({ weekStart, finalizedAt: new Date(0) })),
    );
  }

  lockShared(): Promise<{ weekStart: string; finalized: boolean }[]> {
    return Promise.reject(new Error('unused: WeekStatus never locks'));
  }
}

describe('WeekStatus.finalizedOf (US-04-05-api AC-2, BR-015)', () => {
  it('answers an empty set without a repository call for no dates (AC-2)', async () => {
    const repo = new FakeWeekRepository();

    const result = await new WeekStatus(repo).finalizedOf(
      { workspaceId: 'ws-1', dates: [] },
      TX,
    );

    expect(result.size).toBe(0);
    expect(repo.calls).toEqual([]);
  });

  it('queries one Monday for two dates of the same week, in the caller transaction (AC-2)', async () => {
    const repo = new FakeWeekRepository();

    await new WeekStatus(repo).finalizedOf(
      {
        workspaceId: 'ws-1',
        dates: ['2026-03-16', '2026-03-22', '2026-03-18'],
      },
      TX,
    );

    expect(repo.calls).toEqual([
      { workspaceId: 'ws-1', weekStarts: ['2026-03-16'], tx: TX },
    ]);
  });

  it('answers every date of a finalized week and no date of another week (AC-2)', async () => {
    const repo = new FakeWeekRepository(new Set(['2026-03-16']));

    const result = await new WeekStatus(repo).finalizedOf(
      {
        workspaceId: 'ws-1',
        dates: ['2026-03-16', '2026-03-22', '2026-03-23'],
      },
      TX,
    );

    expect([...result].sort()).toEqual(['2026-03-16', '2026-03-22']);
  });

  it('treats an open week and a week without a row alike: not finalized (AC-2)', async () => {
    const repo = new FakeWeekRepository(new Set(['2026-03-09']));

    const result = await new WeekStatus(repo).finalizedOf(
      { workspaceId: 'ws-1', dates: ['2026-03-18', '2026-03-25'] },
      TX,
    );

    expect(result.has('2026-03-18')).toBe(false);
    expect(result.has('2026-03-25')).toBe(false);
  });

  it('uses the Monday of a year-end week (AC-2)', async () => {
    const repo = new FakeWeekRepository(new Set(['2026-12-28']));

    const result = await new WeekStatus(repo).finalizedOf(
      { workspaceId: 'ws-1', dates: ['2027-01-01'] },
      TX,
    );

    expect(result.has('2027-01-01')).toBe(true);
  });
});
