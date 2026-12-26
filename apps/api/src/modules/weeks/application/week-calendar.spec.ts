import { vi } from 'vitest';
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

describe('WeekCalendar.currentWeek (US-04-05-api AC-1, ADR-017)', () => {
  it('answers the Monday and Sunday of the week of today (AC-1)', async () => {
    const { history, calendar } = setup(new Date('2026-03-18T12:00:00Z'));
    history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'UTC',
      effectiveFromWeek: '2026-03-09',
    });

    await expect(calendar.currentWeek('ws-1', TX)).resolves.toEqual({
      weekStart: '2026-03-16',
      weekEnd: '2026-03-22',
    });
  });

  it.each([
    [
      'Sunday 23:59 UTC',
      '2026-03-22T23:59:00Z',
      'UTC',
      '2026-03-16',
      '2026-03-22',
    ],
    [
      'Monday 00:00 UTC',
      '2026-03-23T00:00:00Z',
      'UTC',
      '2026-03-23',
      '2026-03-29',
    ],
    // Tokyo is UTC+9: 14:59 UTC on Sunday is 23:59 Sunday, 15:00 UTC is Monday 00:00.
    [
      'Sunday 23:59 Tokyo',
      '2026-03-22T14:59:00Z',
      'Asia/Tokyo',
      '2026-03-16',
      '2026-03-22',
    ],
    [
      'Monday 00:00 Tokyo',
      '2026-03-22T15:00:00Z',
      'Asia/Tokyo',
      '2026-03-23',
      '2026-03-29',
    ],
  ])(
    '%s: the week of the Workspace timezone (AC-1)',
    async (_name, instant, timeZone, weekStart, weekEnd) => {
      const { history, calendar } = setup(new Date(instant));
      history.rows.push({
        workspaceId: 'ws-1',
        timeZone,
        effectiveFromWeek: '2026-03-09',
      });

      await expect(calendar.currentWeek('ws-1', TX)).resolves.toEqual({
        weekStart,
        weekEnd,
      });
    },
  );

  it('takes the entry in force after a timezone change and reads that Workspace only, in the caller transaction (AC-1)', async () => {
    const { history, calendar } = setup(new Date('2026-06-10T12:00:00Z'));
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
      { workspaceId: 'ws-2', timeZone: 'UTC', effectiveFromWeek: '2026-03-09' },
    );

    await expect(calendar.currentWeek('ws-1', OTHER_TX)).resolves.toEqual({
      weekStart: '2026-06-08',
      weekEnd: '2026-06-14',
    });
    expect(history.listed.every((call) => call.workspaceId === 'ws-1')).toBe(
      true,
    );
    expect(history.listed.every((call) => call.tx === OTHER_TX)).toBe(true);
  });

  it('throws the invariant error when no entry owns now (AC-1)', async () => {
    const { calendar } = setup();

    await expect(calendar.currentWeek('ws-1', TX)).rejects.toThrow(NO_ENTRY);
  });
});

describe('WeekCalendar.weeksOfInstants (US-05-01-api AC-2, AC-3, AC-6, ADR-014)', () => {
  const rows = (...entries: [string, string, string][]) =>
    entries.map(([workspaceId, timeZone, effectiveFromWeek]) => ({
      workspaceId,
      timeZone,
      effectiveFromWeek,
    }));

  it('answers each instant in input order, duplicates kept, from one read (AC-3)', async () => {
    const { history, calendar } = setup();
    history.rows.push(
      ...rows(
        ['ws-1', 'America/New_York', '2026-10-26'],
        ['ws-1', 'Europe/Kyiv', '2026-11-02'],
      ),
    );
    const instants = [
      new Date('2026-11-01T22:00:00Z'),
      new Date('2026-11-01T21:59:59.999Z'),
      new Date('2026-11-01T22:00:00Z'),
    ];

    await expect(
      calendar.weeksOfInstants('ws-1', instants, TX),
    ).resolves.toEqual([
      { weekStart: '2026-11-02', timeZone: 'Europe/Kyiv' },
      { weekStart: '2026-10-26', timeZone: 'America/New_York' },
      { weekStart: '2026-11-02', timeZone: 'Europe/Kyiv' },
    ]);
    expect(history.listed).toHaveLength(1);
  });

  it('reads the history once for many instants (AC-3)', async () => {
    const { history, calendar } = setup();
    history.rows.push(...rows(['ws-1', 'UTC', '2026-03-09']));
    const instants = Array.from(
      { length: 50 },
      (_, day) => new Date(Date.UTC(2026, 2, 10 + day)),
    );

    const result = await calendar.weeksOfInstants('ws-1', instants, TX);

    expect(result).toHaveLength(50);
    expect(history.listed).toHaveLength(1);
  });

  it('returns [] for an empty list without reading (AC-3)', async () => {
    const { history, calendar } = setup();

    await expect(calendar.weeksOfInstants('ws-1', [], TX)).resolves.toEqual([]);
    expect(history.listed).toHaveLength(0);
  });

  it('rejects the whole call when one instant has no owning entry (AC-2)', async () => {
    const { calendar, history } = setup();
    history.rows.push(...rows(['ws-1', 'UTC', '2026-03-16']));

    await expect(
      calendar.weeksOfInstants(
        'ws-1',
        [new Date('2026-03-17T00:00:00Z'), new Date('2026-03-15T23:59:59Z')],
        TX,
      ),
    ).rejects.toThrow(NO_ENTRY);
  });

  it('rejects a Workspace with no entry with the constant Error (AC-2)', async () => {
    const { calendar } = setup();

    await expect(
      calendar.weeksOfInstants('ws-1', [new Date('2026-03-17T00:00:00Z')], TX),
    ).rejects.toThrow(NO_ENTRY);
  });

  it('reads that Workspace only, in the caller transaction, and not the clock (AC-6)', async () => {
    const { clock, history, calendar } = setup();
    const reads = vi.spyOn(clock, 'now');
    history.rows.push(
      ...rows(
        ['ws-1', 'UTC', '2026-03-09'],
        ['ws-2', 'Asia/Tokyo', '2026-03-09'],
      ),
    );

    const result = await calendar.weeksOfInstants(
      'ws-1',
      [new Date('2026-03-15T23:30:00Z')],
      OTHER_TX,
    );

    expect(result).toEqual([{ weekStart: '2026-03-09', timeZone: 'UTC' }]);
    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
    expect(reads).not.toHaveBeenCalled();
  });
});

describe('WeekCalendar.positionOf (AC-1, AC-3, AC-5, AC-6)', () => {
  const utc = { timeZone: 'UTC', effectiveFromWeek: '2000-01-03' };
  const seed = (
    now: string,
    entries: TimeZoneEntry[] = [utc],
    workspaceId = 'ws-1',
  ) => {
    const base = setup(new Date(now));
    base.history.rows.push(...entries.map((e) => ({ ...e, workspaceId })));
    return base;
  };

  it.each([
    ['past', '2026-03-09', '2026-03-15', true],
    ['current', '2026-03-16', '2026-03-22', false],
    ['future', '2026-03-23', '2026-03-29', false],
  ])(
    'answers a %s week with its Sunday, zone and the current Monday (AC-1)',
    async (kind, weekStart, weekEnd, reviewable) => {
      const { calendar } = seed('2026-03-18T12:00:00Z');

      await expect(calendar.positionOf('ws-1', weekStart, TX)).resolves.toEqual(
        {
          weekStart,
          weekEnd,
          timeZone: 'UTC',
          kind,
          currentWeekStart: '2026-03-16',
          reviewable,
        },
      );
    },
  );

  it('judges the current week in the zone that owns now (AC-1)', async () => {
    // Sunday 23:30Z is already Monday 2026-03-23 in Tokyo.
    const { calendar } = seed('2026-03-22T23:30:00Z', [
      { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2000-01-03' },
    ]);

    await expect(
      calendar.positionOf('ws-1', '2026-03-23', TX),
    ).resolves.toMatchObject({
      kind: 'current',
      currentWeekStart: '2026-03-23',
      timeZone: 'Asia/Tokyo',
    });
  });

  it('moves the current Monday with the clock (AC-3)', async () => {
    const { calendar, clock } = seed('2026-03-18T12:00:00Z');
    clock.set(new Date('2026-03-23T00:00:00Z'));

    await expect(
      calendar.positionOf('ws-1', '2026-03-16', TX),
    ).resolves.toMatchObject({
      kind: 'past',
      currentWeekStart: '2026-03-23',
    });
  });

  it('keeps the earlier zone for a week before a later entry starts (AC-5)', async () => {
    const { calendar } = seed('2026-03-18T12:00:00Z', [
      utc,
      { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-06-01' },
    ]);

    await expect(
      calendar.positionOf('ws-1', '2026-03-16', TX),
    ).resolves.toMatchObject({
      weekStart: '2026-03-16',
      weekEnd: '2026-03-22',
      timeZone: 'UTC',
    });
    await expect(
      calendar.positionOf('ws-1', '2026-06-01', TX),
    ).resolves.toMatchObject({
      weekEnd: '2026-06-07',
      timeZone: 'Asia/Tokyo',
      kind: 'future',
    });
  });

  it('reads the history once, of that Workspace, in the caller transaction (AC-1)', async () => {
    const { calendar, history } = seed('2026-03-18T12:00:00Z', [utc]);
    history.rows.push({ ...utc, workspaceId: 'ws-2', timeZone: 'Asia/Tokyo' });

    await calendar.positionOf('ws-1', '2026-03-16', OTHER_TX);

    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
    expect(history.inserted).toEqual([]);
  });

  it('rejects when the Workspace has no timezone entry (AC-6)', async () => {
    const { calendar } = seed('2026-03-18T12:00:00Z', []);

    await expect(calendar.positionOf('ws-1', '2026-03-16', TX)).rejects.toThrow(
      /no timezone entry/,
    );
  });
});

describe('WeekCalendar.positionOf reviewable (US-08-12-api, BR-028, D61)', () => {
  const NOW = new Date('2026-03-18T12:00:00Z');
  const since = (effectiveFromWeek: string, timeZone = 'UTC') => ({
    workspaceId: 'ws-1',
    timeZone,
    effectiveFromWeek,
  });

  // The expected literal is also what Reflection does: `pastWeek` answers only those weeks.
  it.each([
    ['the week before the current one', '2026-02-09', '2026-03-09', true],
    ['the first week of use, past', '2026-02-09', '2026-02-09', true],
    [
      'the week before the first week of use',
      '2026-02-09',
      '2026-02-02',
      false,
    ],
    ['the current week', '2026-02-09', '2026-03-16', false],
    ['the first week of use while current', '2026-03-16', '2026-03-16', false],
    ['a future week', '2026-02-09', '2026-03-23', false],
  ])(
    'answers %s as Reflection does (AC-1, AC-2)',
    async (_name, firstWeek, week, expected) => {
      const { calendar, history } = setup(NOW);
      history.rows.push(since(firstWeek));

      await expect(
        calendar.positionOf('ws-1', week, TX),
      ).resolves.toMatchObject({ reviewable: expected });
      expect((await calendar.pastWeek('ws-1', week, TX)) !== null).toBe(
        expected,
      );
    },
  );

  it('turns reviewable when the clock moves into the next week (AC-2)', async () => {
    const { calendar, clock, history } = setup(NOW);
    history.rows.push(since('2026-02-09'));

    await expect(
      calendar.positionOf('ws-1', '2026-03-16', TX),
    ).resolves.toMatchObject({ kind: 'current', reviewable: false });
    clock.set(new Date('2026-03-23T00:00:00Z'));
    await expect(
      calendar.positionOf('ws-1', '2026-03-16', TX),
    ).resolves.toMatchObject({ kind: 'past', reviewable: true });
  });

  it.each([
    ['the earliest entry week', '2026-02-09', true],
    ['the week before it', '2026-02-02', false],
  ])(
    'takes the first week of use from the earliest of several entries, not listed first: %s (AC-1, AC-2)',
    async (_name, week, expected) => {
      const { calendar, history } = setup(NOW);
      history.rows.push(since('2026-03-02', 'Asia/Tokyo'), since('2026-02-09'));

      await expect(
        calendar.positionOf('ws-1', week, TX),
      ).resolves.toMatchObject({ reviewable: expected });
      expect((await calendar.pastWeek('ws-1', week, TX)) !== null).toBe(
        expected,
      );
    },
  );
});

describe('WeekCalendar.weekAfter (AC-3)', () => {
  it('adds calendar weeks without reading the history', () => {
    const { calendar, history } = setup();

    expect(calendar.weekAfter('2026-03-16', 4)).toBe('2026-04-13');
    expect(history.listed).toEqual([]);
  });
});

describe('WeekCalendar.weekEndOf (US-06-18-api AC-3)', () => {
  it.each([
    ['a Monday', '2026-03-16', '2026-03-22'],
    ['across a year', '2026-12-28', '2027-01-03'],
    ['across a leap day', '2024-02-26', '2024-03-03'],
    ['the last readable Monday', '9999-12-20', '9999-12-26'],
  ])(
    'gives the Sunday of %s without reading the history (AC-3)',
    (_name, monday, sunday) => {
      const { calendar, history } = setup();

      expect(calendar.weekEndOf(monday)).toBe(sunday);
      expect(history.listed).toEqual([]);
    },
  );

  it('throws RangeError for a day that is not a Monday (AC-3)', () => {
    const { calendar } = setup();

    expect(() => calendar.weekEndOf('2026-03-17')).toThrow(RangeError);
  });
});

describe('WeekCalendar.relativeWeek (US-07-01-api AC-1, AC-4, BR-018, D-04-17)', () => {
  const rowsOf = (history: InMemoryHistory, ...entries: [string, string][]) =>
    history.rows.push(
      ...entries.map(([timeZone, effectiveFromWeek]) => ({
        workspaceId: 'ws-1',
        timeZone,
        effectiveFromWeek,
      })),
    );

  it.each([
    [0, '2026-03-16', '2026-03-22'],
    [-1, '2026-03-09', '2026-03-15'],
  ])(
    'answers the Monday, Sunday, zone and first week at offset %i (AC-1, AC-4)',
    async (offset, weekStart, weekEnd) => {
      const { history, calendar } = setup(new Date('2026-03-18T12:00:00Z'));
      rowsOf(history, ['UTC', '2026-02-02'], ['UTC', '2026-01-05']);

      await expect(calendar.relativeWeek('ws-1', offset, TX)).resolves.toEqual({
        weekStart,
        weekEnd,
        timeZone: 'UTC',
        firstWeekStart: '2026-01-05',
      });
    },
  );

  // Kyiv Monday 2026-03-16 00:00 is 2026-03-15T22:00:00Z.
  it.each([
    ['the last instant of Sunday', '2026-03-15T21:59:59.999Z', '2026-03-09'],
    ['Monday 00:00', '2026-03-15T22:00:00Z', '2026-03-16'],
  ])(
    'judges the current week in the local zone at %s (AC-1)',
    async (_name, instant, weekStart) => {
      const { history, calendar } = setup(new Date(instant));
      rowsOf(history, ['Europe/Kyiv', '2000-01-03']);

      await expect(calendar.relativeWeek('ws-1', 0, TX)).resolves.toMatchObject(
        { weekStart },
      );
    },
  );

  it('keeps the old zone for the previous week when the new zone starts with the current week (AC-1)', async () => {
    const { history, calendar } = setup(new Date('2026-03-18T12:00:00Z'));
    rowsOf(
      history,
      ['Europe/Kyiv', '2000-01-03'],
      ['Asia/Tokyo', '2026-03-16'],
    );

    await expect(calendar.relativeWeek('ws-1', 0, TX)).resolves.toMatchObject({
      weekStart: '2026-03-16',
      timeZone: 'Asia/Tokyo',
    });
    await expect(calendar.relativeWeek('ws-1', -1, TX)).resolves.toMatchObject({
      weekStart: '2026-03-09',
      timeZone: 'Europe/Kyiv',
    });
  });

  it('reads the history of that Workspace once, in the caller transaction (AC-1)', async () => {
    const { history, calendar } = setup(new Date('2026-03-18T12:00:00Z'));
    rowsOf(history, ['UTC', '2000-01-03']);

    await calendar.relativeWeek('ws-1', -1, OTHER_TX);

    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
  });

  it('rejects for a Workspace without an entry (AC-1)', async () => {
    const { calendar } = setup();

    await expect(calendar.relativeWeek('ws-1', 0, TX)).rejects.toThrow(
      NO_ENTRY,
    );
  });
});

describe('WeekCalendar.pastWeek (US-08-03-api)', () => {
  function seeded() {
    const reads = setup(new Date('2026-03-18T12:00:00Z'));
    reads.history.rows.push({
      workspaceId: 'ws-1',
      timeZone: 'Europe/Kyiv',
      effectiveFromWeek: '2026-02-09',
    });
    return reads;
  }

  it('answers the week with its Sunday, zone and bounds from one history and one clock read (AC-5)', async () => {
    const { clock, history, calendar } = seeded();
    const now = vi.spyOn(clock, 'now');

    await expect(
      calendar.pastWeek('ws-1', '2026-03-02', OTHER_TX),
    ).resolves.toEqual({
      weekStart: '2026-03-02',
      weekEnd: '2026-03-08',
      timeZone: 'Europe/Kyiv',
      bounds: {
        start: new Date('2026-03-01T22:00:00.000Z'),
        end: new Date('2026-03-08T22:00:00.000Z'),
      },
    });

    expect(history.listed).toEqual([{ workspaceId: 'ws-1', tx: OTHER_TX }]);
    expect(now).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the current week', '2026-03-16'],
    ['the week before the first', '2026-02-02'],
  ])('answers null for %s (AC-5)', async (_name, week) => {
    const { calendar } = seeded();

    await expect(calendar.pastWeek('ws-1', week, TX)).resolves.toBeNull();
  });
});
