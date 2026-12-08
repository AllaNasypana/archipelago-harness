import { FakeClock } from '../../../../test/support/fake-clock.js';
import { WEEK_VECTORS } from '../../../../test/support/week-vectors.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { TimeZoneEntry } from '../domain/week.js';
import { TimeZoneHistoryRepository } from './time-zone-history-repository.js';
import { WeekCalendar } from './week-calendar.js';

const NO_ENTRY = 'weeks: no timezone entry for the instant';
const TX: TransactionContext = { kind: 'transaction' };
const OTHER_TX: TransactionContext = { kind: 'transaction' };

class InMemoryHistory extends TimeZoneHistoryRepository {
  readonly rows: (TimeZoneEntry & { workspaceId: string })[] = [];
  readonly listed: { workspaceId: string; tx: TransactionContext }[] = [];
  readonly inserted: TransactionContext[] = [];

  insert(
    entry: TimeZoneEntry & { workspaceId: string },
    tx: TransactionContext,
  ): Promise<void> {
    this.rows.push(entry);
    this.inserted.push(tx);
    return Promise.resolve();
  }

  listOf(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<TimeZoneEntry[]> {
    this.listed.push({ workspaceId, tx });
    return Promise.resolve(
      this.rows
        .filter((row) => row.workspaceId === workspaceId)
        .map(({ timeZone, effectiveFromWeek }) => ({
          timeZone,
          effectiveFromWeek,
        })),
    );
  }
}

function setup(now = new Date('2026-03-16T00:00:00Z')) {
  const clock = new FakeClock(now);
  const history = new InMemoryHistory();
  return { clock, history, calendar: new WeekCalendar(clock, history) };
}

describe('WeekCalendar.today (AC-5, AC-7, ADR-014)', () => {
  it.each(WEEK_VECTORS)(
    'answers $today at $instant in $timeZone from the Workspace entry (AC-5)',
    async ({ timeZone, instant, monday, today }) => {
      const { clock, history, calendar } = setup(instant);
      history.rows.push({
        workspaceId: 'ws-1',
        timeZone,
        effectiveFromWeek: monday,
      });
      clock.set(instant);

      await expect(calendar.today('ws-1', TX)).resolves.toBe(today);
    },
  );

  it('reads the entries of that Workspace only, in the caller transaction (AC-5)', async () => {
    const { history, calendar } = setup(new Date('2026-03-16T12:00:00Z'));
    history.rows.push(
      {
        workspaceId: 'ws-1',
        timeZone: 'Asia/Tokyo',
        effectiveFromWeek: '2026-03-16',
      },
      { workspaceId: 'ws-2', timeZone: 'UTC', effectiveFromWeek: '2026-03-16' },
    );

    await expect(calendar.today('ws-1', OTHER_TX)).resolves.toBe('2026-03-16');

    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
  });

  it('follows the clock: the same entry answers the next day an hour later (AC-5)', async () => {
    const { clock, history, calendar } = setup(
      new Date('2026-03-16T14:59:59.999Z'),
    );
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-16',
    });

    await expect(calendar.today('ws-1', TX)).resolves.toBe('2026-03-16');
    clock.set(new Date('2026-03-16T15:00:00Z'));
    await expect(calendar.today('ws-1', TX)).resolves.toBe('2026-03-17');
  });

  it('throws the constant invariant error when the Workspace has no entry (AC-7)', async () => {
    const { history, calendar } = setup();
    history.rows.push({
      workspaceId: 'ws-other',
      timeZone: 'UTC',
      effectiveFromWeek: '2026-03-16',
    });

    const error = await calendar.today('ws-1', TX).then(
      () => null,
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).constructor).toBe(Error);
    expect((error as Error).message).toBe(NO_ENTRY);
    expect((error as Error).message).not.toContain('ws-1');
  });

  it('throws when now is one millisecond before the first entry starts (AC-7)', async () => {
    // Tokyo Monday 2026-03-16 00:00 is 2026-03-15T15:00:00Z.
    const { history, calendar } = setup(new Date('2026-03-15T14:59:59.999Z'));
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-16',
    });

    await expect(calendar.today('ws-1', TX)).rejects.toThrow(NO_ENTRY);
  });
});

describe('WeekCalendar.startHistory (AC-1, AC-5, ADR-017 Other modules)', () => {
  it('stores the local Monday of the instant in the given zone, in the caller transaction (AC-5)', async () => {
    const { history, calendar } = setup();

    // Sunday 23:00 in Tokyo.
    await calendar.startHistory(
      'ws-1',
      'Asia/Tokyo',
      new Date('2026-03-15T14:00:00Z'),
      TX,
    );

    expect(history.rows).toEqual([
      {
        workspaceId: 'ws-1',
        timeZone: 'Asia/Tokyo',
        effectiveFromWeek: '2026-03-09',
      },
    ]);
    expect(history.inserted).toEqual([TX]);
  });

  it.each(WEEK_VECTORS)(
    'stores $monday for $instant in $timeZone (AC-5)',
    async ({ timeZone, instant, monday }) => {
      const { history, calendar } = setup();

      await calendar.startHistory('ws-1', timeZone, instant, TX);

      expect(history.rows[0]!.effectiveFromWeek).toBe(monday);
    },
  );

  it('does not read the clock: the caller passes its instant (AC-5)', async () => {
    const { history, calendar } = setup(new Date('2030-01-01T00:00:00Z'));

    await calendar.startHistory(
      'ws-1',
      'UTC',
      new Date('2026-03-16T00:00:00Z'),
      TX,
    );

    expect(history.rows[0]!.effectiveFromWeek).toBe('2026-03-16');
  });
});

describe('WeekCalendar.weekOf (US-04-01-api AC-1, AC-7, D-04-17)', () => {
  it.each(WEEK_VECTORS)(
    'answers $monday and $timeZone for the date $today (AC-1)',
    async ({ timeZone, monday, today }) => {
      const { history, calendar } = setup();
      history.rows.push({
        workspaceId: 'ws-1',
        timeZone,
        effectiveFromWeek: monday,
      });

      await expect(calendar.weekOf('ws-1', today, TX)).resolves.toEqual({
        weekStart: monday,
        timeZone,
      });
    },
  );

  it('does not read the clock: the answer is the same at any instant (AC-1)', async () => {
    const { clock, history, calendar } = setup();
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-16',
    });
    const first = await calendar.weekOf('ws-1', '2026-03-18', TX);
    clock.set(new Date('2035-01-01T00:00:00Z'));

    await expect(calendar.weekOf('ws-1', '2026-03-18', TX)).resolves.toEqual(
      first,
    );
  });

  it('reads the entries of that Workspace only, in the caller transaction (AC-1)', async () => {
    const { history, calendar } = setup();
    history.rows.push(
      {
        workspaceId: 'ws-1',
        timeZone: 'Asia/Tokyo',
        effectiveFromWeek: '2026-03-09',
      },
      { workspaceId: 'ws-2', timeZone: 'UTC', effectiveFromWeek: '2026-03-09' },
    );

    await expect(
      calendar.weekOf('ws-1', '2026-03-18', OTHER_TX),
    ).resolves.toEqual({
      weekStart: '2026-03-16',
      timeZone: 'Asia/Tokyo',
    });
    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
  });

  it('keeps an earlier week in its zone after a later entry (AC-1)', async () => {
    const { history, calendar } = setup();
    history.rows.push(
      {
        workspaceId: 'ws-1',
        timeZone: 'Europe/Kyiv',
        effectiveFromWeek: '2026-03-09',
      },
      {
        workspaceId: 'ws-1',
        timeZone: 'Asia/Tokyo',
        effectiveFromWeek: '2026-06-01',
      },
    );

    await expect(calendar.weekOf('ws-1', '2026-03-18', TX)).resolves.toEqual({
      weekStart: '2026-03-16',
      timeZone: 'Europe/Kyiv',
    });
    await expect(calendar.weekOf('ws-1', '2026-06-03', TX)).resolves.toEqual({
      weekStart: '2026-06-01',
      timeZone: 'Asia/Tokyo',
    });
  });

  it('takes the earliest entry zone for a week before the first entry (AC-1)', async () => {
    const { history, calendar } = setup();
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Europe/Kyiv',
      effectiveFromWeek: '2026-03-16',
    });

    await expect(calendar.weekOf('ws-1', '2025-01-01', TX)).resolves.toEqual({
      weekStart: '2024-12-30',
      timeZone: 'Europe/Kyiv',
    });
  });

  it.each(['2026-02-30', 'x', ''])(
    'rejects the date %j before any query (AC-7)',
    async (date) => {
      const { history, calendar } = setup();

      await expect(calendar.weekOf('ws-1', date, TX)).rejects.toThrow(
        RangeError,
      );
      expect(history.listed).toEqual([]);
    },
  );

  it('throws a plain Error when the Workspace has no entry (AC-7)', async () => {
    const { calendar } = setup();

    const error = await calendar.weekOf('ws-1', '2026-03-18', TX).then(
      () => null,
      (caught: unknown) => caught,
    );

    expect((error as Error).constructor).toBe(Error);
    expect((error as Error).message).toBe(
      'weeks: no timezone entry for the week',
    );
  });
});

describe('WeekCalendar.dayBounds (US-04-03-api AC-6, D-04-17)', () => {
  it('answers the instants of the date in the zone of its week (AC-6)', async () => {
    const { history, calendar } = setup();
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-16',
    });

    await expect(calendar.dayBounds('ws-1', '2026-03-18', TX)).resolves.toEqual(
      {
        start: new Date('2026-03-17T15:00:00.000Z'),
        end: new Date('2026-03-18T15:00:00.000Z'),
      },
    );
  });

  it('keeps each week in its own zone after a zone change, also on its Sunday (AC-6)', async () => {
    const { history, calendar } = setup();
    history.rows.push(
      {
        workspaceId: 'ws-1',
        timeZone: 'Europe/Kyiv',
        effectiveFromWeek: '2026-03-09',
      },
      {
        workspaceId: 'ws-1',
        timeZone: 'Asia/Tokyo',
        effectiveFromWeek: '2026-06-01',
      },
    );

    await expect(calendar.dayBounds('ws-1', '2026-03-18', TX)).resolves.toEqual(
      {
        start: new Date('2026-03-17T22:00:00.000Z'),
        end: new Date('2026-03-18T22:00:00.000Z'),
      },
    );
    await expect(calendar.dayBounds('ws-1', '2026-06-07', TX)).resolves.toEqual(
      {
        start: new Date('2026-06-06T15:00:00.000Z'),
        end: new Date('2026-06-07T15:00:00.000Z'),
      },
    );
  });

  it('takes the earliest entry zone for a date before the first entry (AC-6, D-04-17)', async () => {
    const { history, calendar } = setup();
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-16',
    });

    await expect(calendar.dayBounds('ws-1', '2025-01-01', TX)).resolves.toEqual(
      {
        start: new Date('2024-12-31T15:00:00.000Z'),
        end: new Date('2025-01-01T15:00:00.000Z'),
      },
    );
  });

  it('reads the entries of that Workspace only, in the caller transaction, and not the clock (AC-6)', async () => {
    const { clock, history, calendar } = setup();
    history.rows.push(
      { workspaceId: 'ws-1', timeZone: 'UTC', effectiveFromWeek: '2026-03-09' },
      {
        workspaceId: 'ws-2',
        timeZone: 'Asia/Tokyo',
        effectiveFromWeek: '2026-03-09',
      },
    );
    const first = await calendar.dayBounds('ws-1', '2026-03-18', OTHER_TX);
    clock.set(new Date('2035-01-01T00:00:00Z'));

    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
    expect(first.start).toEqual(new Date('2026-03-18T00:00:00.000Z'));
    await expect(calendar.dayBounds('ws-1', '2026-03-18', TX)).resolves.toEqual(
      first,
    );
  });

  it.each(['2026-02-30', 'x', ''])(
    'rejects the date %j with RangeError before any query (AC-6)',
    async (date) => {
      const { history, calendar } = setup();

      await expect(calendar.dayBounds('ws-1', date, TX)).rejects.toThrow(
        RangeError,
      );
      expect(history.listed).toEqual([]);
    },
  );

  it('throws a plain Error when the Workspace has no entry (AC-6)', async () => {
    const { calendar } = setup();

    const error = await calendar.dayBounds('ws-1', '2026-03-18', TX).then(
      () => null,
      (caught: unknown) => caught,
    );

    expect((error as Error).constructor).toBe(Error);
    expect((error as Error).message).toBe(
      'weeks: no timezone entry for the week',
    );
  });
});
