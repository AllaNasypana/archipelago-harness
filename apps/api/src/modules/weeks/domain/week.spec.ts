import { WEEK_VECTORS } from '../../../../test/support/week-vectors.js';
import {
  assertMonday,
  dayBoundsOf,
  firstWeekOf,
  isMonday,
  mondayOf,
  pastWeeksOf,
  timeZoneOfWeek,
  todayOf,
  weekAfter,
  weekBoundsOf,
  weekContaining,
  weekDaysOf,
  weekEndOf,
  weekKindOf,
  weekOfInstant,
  type TimeZoneEntry,
} from './week.js';

const NO_ENTRY = 'weeks: no timezone entry for the instant';
const at = (iso: string) => new Date(iso);
const entry = (timeZone: string, effectiveFromWeek: string): TimeZoneEntry => ({
  timeZone,
  effectiveFromWeek,
});

describe('weekBoundsOf (US-08-03-api, BR-018, D-05-07, D48)', () => {
  const kyiv = [entry('Europe/Kyiv', '2026-01-05')];
  const east = [
    entry('America/New_York', '2026-01-05'),
    entry('Europe/Kyiv', '2026-11-02'),
  ];
  const west = [
    entry('Europe/Kyiv', '2026-01-05'),
    entry('America/New_York', '2026-11-02'),
  ];
  const firstUse = [entry('Europe/Kyiv', '2026-03-02')];

  it.each([
    [
      'a DST change inside one timezone',
      kyiv,
      '2026-03-23',
      '2026-03-22T22:00:00.000Z',
      '2026-03-29T21:00:00.000Z',
      '2026-03-16',
    ],
    [
      'the week before a change to the east',
      east,
      '2026-10-26',
      '2026-10-26T04:00:00.000Z',
      '2026-11-01T22:00:00.000Z',
      '2026-10-19',
    ],
    [
      'the week of a change to the east',
      east,
      '2026-11-02',
      '2026-11-01T22:00:00.000Z',
      '2026-11-08T22:00:00.000Z',
      '2026-10-26',
    ],
    [
      'the week before a change to the west',
      west,
      '2026-10-26',
      '2026-10-25T22:00:00.000Z',
      '2026-11-01T22:00:00.000Z',
      '2026-10-19',
    ],
    [
      'the week of a change to the west',
      west,
      '2026-11-02',
      '2026-11-01T22:00:00.000Z',
      '2026-11-09T05:00:00.000Z',
      '2026-10-26',
    ],
    [
      'the first week of use',
      firstUse,
      '2026-03-02',
      '2026-03-01T22:00:00.000Z',
      '2026-03-08T22:00:00.000Z',
      null,
    ],
  ])(
    'bounds %s as weekOfInstant does, up to the start of the next week (AC-5)',
    (_name, history, weekStart, start, end, previous) => {
      const bounds = weekBoundsOf(history, weekStart);
      const weekAt = (ms: number) =>
        weekOfInstant(history, new Date(ms)).weekStart;

      expect(bounds).toEqual({ start: at(start), end: at(end) });
      expect(weekBoundsOf(history, weekAfter(weekStart, 1)).start).toEqual(
        at(end),
      );
      expect(weekAt(bounds.start.getTime())).toBe(weekStart);
      expect(weekAt(bounds.end.getTime() - 1)).toBe(weekStart);
      // Before the first week of use no entry owns the instant.
      if (previous !== null) {
        expect(weekAt(bounds.start.getTime() - 1)).toBe(previous);
      }
    },
  );
});

describe('weekContaining (BR-018, A2, ADR-017 Tests)', () => {
  it.each(WEEK_VECTORS)(
    'answers the local Monday $monday for $instant in $timeZone (AC-5)',
    ({ timeZone, instant, monday }) => {
      expect(weekContaining(instant, timeZone)).toBe(monday);
    },
  );
});

describe('todayOf with one entry (BR-018, ADR-017 Tests)', () => {
  it.each(WEEK_VECTORS)(
    'answers the local date $today for $instant in $timeZone (AC-5)',
    ({ timeZone, instant, monday, today }) => {
      expect(todayOf([entry(timeZone, monday)], instant)).toBe(today);
    },
  );
});

describe('todayOf with two entries (D-03-33, D22)', () => {
  const east = [
    entry('America/New_York', '2026-10-26'),
    entry('Europe/Kyiv', '2026-11-02'),
  ];
  const west = [
    entry('Europe/Kyiv', '2026-10-26'),
    entry('America/New_York', '2026-11-02'),
  ];

  it.each([
    [
      '2026-11-01T21:59:59.999Z',
      '2026-11-01',
      'New York still owns it, B has not started',
    ],
    [
      '2026-11-01T22:00:00Z',
      '2026-11-02',
      'Kyiv owns it from its Monday 00:00',
    ],
    ['2026-11-01T23:00:00Z', '2026-11-02', 'Kyiv owns it'],
  ])('switching east: %s gives %s (%s) (AC-6)', (instant, today) => {
    expect(todayOf(east, at(instant))).toBe(today);
  });

  it.each([
    ['2026-11-02T02:00:00Z', '2026-11-02'],
    ['2026-11-02T04:59:59.999Z', '2026-11-02'],
    ['2026-11-02T05:00:00Z', '2026-11-02'],
    // New York owns it (17:30 on the 2nd); Kyiv's A would say 2026-11-03.
    ['2026-11-02T22:30:00Z', '2026-11-02'],
  ])('switching west: %s gives %s (AC-6)', (instant, today) => {
    expect(todayOf(west, at(instant))).toBe(today);
  });

  it('ignores an entry whose Monday has not started and uses the earlier zone (AC-6)', () => {
    // 2026-10-30T23:30Z is 2026-10-30 in New York but 2026-10-31 01:30 in Kyiv.
    expect(todayOf(east, at('2026-10-30T23:30:00Z'))).toBe('2026-10-30');
    expect(todayOf(west, at('2026-10-30T23:30:00Z'))).toBe('2026-10-31');
  });

  it('does not depend on the order of the entries (AC-6)', () => {
    for (const history of [east, west]) {
      for (const instant of [
        '2026-10-30T23:30:00Z',
        '2026-11-01T22:00:00Z',
        '2026-11-02T22:30:00Z',
      ]) {
        expect(todayOf([...history].reverse(), at(instant))).toBe(
          todayOf(history, at(instant)),
        );
      }
    }
  });
});

describe('todayOf without an owning entry (C1)', () => {
  // Kyiv Monday 2026-03-16 00:00 is 2026-03-15T22:00:00Z.
  const history = [entry('Europe/Kyiv', '2026-03-16')];

  it('throws a plain Error with a constant message when there are no entries (AC-7)', () => {
    let caught: unknown;
    try {
      todayOf([], at('2026-03-16T00:00:00Z'));
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).constructor).toBe(Error);
    expect((caught as Error).message).toBe(NO_ENTRY);
  });

  it('throws one millisecond before the first entry starts (AC-7)', () => {
    expect(() => todayOf(history, at('2026-03-15T21:59:59.999Z'))).toThrow(
      NO_ENTRY,
    );
  });

  it('answers at the first entry start (AC-7)', () => {
    expect(todayOf(history, at('2026-03-15T22:00:00Z'))).toBe('2026-03-16');
  });

  it('names no zone in the message (AC-7)', () => {
    let message = '';
    try {
      todayOf(history, at('2026-03-15T21:59:59.999Z'));
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toBe(NO_ENTRY);
    expect(message).not.toContain('Kyiv');
  });
});

describe('mondayOf (BR-018, D22, US-04-01-api AC-1)', () => {
  it.each([
    ['a Monday', '2026-03-16', '2026-03-16'],
    ['a Tuesday', '2026-03-17', '2026-03-16'],
    ['a Sunday', '2026-03-22', '2026-03-16'],
    ['a Sunday before a Monday', '2026-03-15', '2026-03-09'],
    ['a year boundary', '2027-01-01', '2026-12-28'],
    ['a year boundary Monday', '2024-01-01', '2024-01-01'],
    ['the leap day', '2024-02-29', '2024-02-26'],
    ['the day after the leap day', '2024-03-01', '2024-02-26'],
  ])('answers the Monday on or before %s (AC-1)', (_name, date, monday) => {
    expect(mondayOf(date)).toBe(monday);
  });

  it.each(['2026-02-30', '2026-13-01', '2026-00-10', 'x', '', '2026-3-16'])(
    'rejects %j with a RangeError (AC-7)',
    (date) => {
      expect(() => mondayOf(date)).toThrow(RangeError);
    },
  );
});

describe('assertMonday (US-04-01-api AC-7)', () => {
  it('accepts a Monday', () => {
    expect(() => assertMonday('2026-03-16')).not.toThrow();
  });

  it.each(['2026-03-17', '2026-03-22', '2026-02-30', 'x', ''])(
    'rejects %j with a RangeError (AC-7)',
    (weekStart) => {
      expect(() => assertMonday(weekStart)).toThrow(RangeError);
    },
  );
});

describe('timeZoneOfWeek (D-04-17, D-03-33, US-04-01-api AC-1)', () => {
  it('answers the only entry', () => {
    expect(
      timeZoneOfWeek([entry('Europe/Kyiv', '2026-03-09')], '2026-03-16'),
    ).toBe('Europe/Kyiv');
  });

  it('answers the zone of the entry whose week equals the week (AC-1)', () => {
    expect(
      timeZoneOfWeek([entry('Europe/Kyiv', '2026-03-16')], '2026-03-16'),
    ).toBe('Europe/Kyiv');
  });

  it.each([
    [
      'east',
      [
        entry('America/New_York', '2026-10-26'),
        entry('Europe/Kyiv', '2026-11-02'),
      ],
    ],
    [
      'west',
      [
        entry('Europe/Kyiv', '2026-10-26'),
        entry('America/New_York', '2026-11-02'),
      ],
    ],
  ])(
    'uses the latest entry not after the week, switching %s (AC-1)',
    (_d, history) => {
      const [first, second] = history as [TimeZoneEntry, TimeZoneEntry];
      expect(timeZoneOfWeek(history, '2026-10-26')).toBe(first.timeZone);
      expect(timeZoneOfWeek(history, '2026-11-02')).toBe(second.timeZone);
      expect(timeZoneOfWeek(history, '2026-12-28')).toBe(second.timeZone);
      expect(timeZoneOfWeek([...history].reverse(), '2026-11-02')).toBe(
        second.timeZone,
      );
    },
  );

  it('takes the earliest entry for a week before the first entry (AC-1)', () => {
    const history = [
      entry('Asia/Tokyo', '2026-11-02'),
      entry('Europe/Kyiv', '2026-10-26'),
    ];
    expect(timeZoneOfWeek(history, '2020-01-06')).toBe('Europe/Kyiv');
  });

  it('leaves an earlier week unchanged when a later entry is added (AC-1)', () => {
    const before = [entry('Europe/Kyiv', '2026-03-09')];
    const after = [...before, entry('Asia/Tokyo', '2026-06-01')];
    expect(timeZoneOfWeek(after, '2026-03-16')).toBe(
      timeZoneOfWeek(before, '2026-03-16'),
    );
  });

  it('throws a plain Error when the history is empty (AC-7)', () => {
    let caught: unknown;
    try {
      timeZoneOfWeek([], '2026-03-16');
    } catch (error) {
      caught = error;
    }
    expect((caught as Error).constructor).toBe(Error);
    expect((caught as Error).message).toBe(
      'weeks: no timezone entry for the week',
    );
  });
});

describe('weekEndOf (BR-018, AC-1)', () => {
  it.each([
    ['2026-03-16', '2026-03-22', 'an ordinary week'],
    ['2026-03-30', '2026-04-05', 'across a month end'],
    ['2026-12-28', '2027-01-03', 'across a year end'],
    ['2024-02-26', '2024-03-03', 'across Feb 29 of a leap year'],
    ['2026-02-23', '2026-03-01', 'across the end of a common February'],
    [
      '2026-03-23',
      '2026-03-29',
      'a week with a DST change is still seven calendar days',
    ],
    ['2026-10-26', '2026-11-01', 'a week ending on a DST change'],
    ['0001-01-01', '0001-01-07', 'lower bound'],
    ['9999-12-20', '9999-12-26', 'last Monday whose Sunday fits YYYY-MM-DD'],
  ])('answers the Sunday of %s as %s (%s)', (monday, sunday) => {
    expect(weekEndOf(monday)).toBe(sunday);
  });

  it.each([
    '2026-03-17',
    '2026-03-22',
    '2026-03-15',
    '2026-02-30',
    '2026-3-16',
    '',
  ])('throws RangeError for %j, which is not a Monday date (AC-1)', (value) => {
    expect(() => weekEndOf(value)).toThrow(RangeError);
  });
});

describe('weekDaysOf (US-08-04-api AC-1)', () => {
  it.each([
    [
      'across a month end',
      '2026-03-30',
      [
        '2026-03-30',
        '2026-03-31',
        '2026-04-01',
        '2026-04-02',
        '2026-04-03',
        '2026-04-04',
        '2026-04-05',
      ],
    ],
    [
      'across a year end',
      '2026-12-28',
      [
        '2026-12-28',
        '2026-12-29',
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02',
        '2027-01-03',
      ],
    ],
    [
      'with Feb 29',
      '2024-02-26',
      [
        '2024-02-26',
        '2024-02-27',
        '2024-02-28',
        '2024-02-29',
        '2024-03-01',
        '2024-03-02',
        '2024-03-03',
      ],
    ],
    [
      'of the last week',
      '9999-12-20',
      [
        '9999-12-20',
        '9999-12-21',
        '9999-12-22',
        '9999-12-23',
        '9999-12-24',
        '9999-12-25',
        '9999-12-26',
      ],
    ],
  ])(
    'gives the seven dates, Monday to Sunday, %s (AC-1)',
    (_name, monday, dates) => {
      expect(weekDaysOf(monday)).toEqual(dates);
    },
  );

  it('throws RangeError for a Tuesday (AC-1)', () => {
    expect(() => weekDaysOf('2026-03-17')).toThrow(RangeError);
  });
});

describe('dayBoundsOf (US-04-03-api AC-6, BR-018, ADR-017 DST)', () => {
  const bounds = (date: string, timeZone: string) => {
    const { start, end } = dayBoundsOf(date, timeZone);
    return { start: start.toISOString(), end: end.toISOString() };
  };

  it('answers Date instances (AC-6)', () => {
    const { start, end } = dayBoundsOf('2026-03-16', 'UTC');
    expect(start).toBeInstanceOf(Date);
    expect(end).toBeInstanceOf(Date);
  });

  it.each([
    [
      'UTC',
      '2026-03-16',
      '2026-03-16T00:00:00.000Z',
      '2026-03-17T00:00:00.000Z',
    ],
    [
      'UTC',
      '2024-02-29',
      '2024-02-29T00:00:00.000Z',
      '2024-03-01T00:00:00.000Z',
    ],
    [
      'UTC',
      '2026-12-31',
      '2026-12-31T00:00:00.000Z',
      '2027-01-01T00:00:00.000Z',
    ],
    [
      'Asia/Tokyo',
      '2026-03-16',
      '2026-03-15T15:00:00.000Z',
      '2026-03-16T15:00:00.000Z',
    ],
    [
      'America/New_York',
      '2026-03-16',
      '2026-03-16T04:00:00.000Z',
      '2026-03-17T04:00:00.000Z',
    ],
  ])(
    'a day in %s: %s runs from %s to %s, the next day start (AC-6)',
    (timeZone, date, start, end) => {
      expect(bounds(date, timeZone)).toEqual({ start, end });
    },
  );

  it('the 23-hour spring-forward day of Europe/Kyiv ends 23 hours after it starts (AC-6)', () => {
    const result = bounds('2026-03-29', 'Europe/Kyiv');
    expect(result).toEqual({
      start: '2026-03-28T22:00:00.000Z',
      end: '2026-03-29T21:00:00.000Z',
    });
    expect(Date.parse(result.end) - Date.parse(result.start)).toBe(
      23 * 3_600_000,
    );
  });

  it('the 25-hour fall-back day of Europe/Kyiv ends 25 hours after it starts (AC-6)', () => {
    const result = bounds('2026-10-25', 'Europe/Kyiv');
    expect(result).toEqual({
      start: '2026-10-24T21:00:00.000Z',
      end: '2026-10-25T22:00:00.000Z',
    });
    expect(Date.parse(result.end) - Date.parse(result.start)).toBe(
      25 * 3_600_000,
    );
  });

  it('a day whose 00:00 does not exist starts at its first instant, 01:00 local (AC-6)', () => {
    // America/Sao_Paulo 2018-11-04: clocks jumped from 00:00 -03:00 to 01:00 -02:00.
    expect(bounds('2018-11-04', 'America/Sao_Paulo')).toEqual({
      start: '2018-11-04T03:00:00.000Z',
      end: '2018-11-05T02:00:00.000Z',
    });
  });

  it('the end of a day is the start of the next date (AC-6)', () => {
    expect(dayBoundsOf('2026-03-28', 'Europe/Kyiv').end).toEqual(
      dayBoundsOf('2026-03-29', 'Europe/Kyiv').start,
    );
    expect(dayBoundsOf('2026-03-29', 'Europe/Kyiv').end).toEqual(
      dayBoundsOf('2026-03-30', 'Europe/Kyiv').start,
    );
  });

  it.each([
    '2026-02-30',
    '2026-1-1',
    '2026-13-01',
    '',
    'x',
    '2026-03-16T00:00:00Z',
  ])(
    'throws RangeError for %j, which is not a real YYYY-MM-DD date (AC-6)',
    (value) => {
      expect(() => dayBoundsOf(value, 'UTC')).toThrow(RangeError);
    },
  );
});

describe('weekOfInstant (US-05-01-api AC-1, AC-2, AC-4, D-05-07)', () => {
  const east = [
    entry('America/New_York', '2026-10-26'),
    entry('Europe/Kyiv', '2026-11-02'),
  ];
  const west = [
    entry('Europe/Kyiv', '2026-10-26'),
    entry('America/New_York', '2026-11-02'),
  ];

  it.each(WEEK_VECTORS)(
    'gives $monday and $timeZone at $instant (AC-1)',
    ({ timeZone, instant, monday }) => {
      expect(weekOfInstant([entry(timeZone, monday)], instant)).toEqual({
        weekStart: monday,
        timeZone,
      });
    },
  );

  it.each(WEEK_VECTORS.filter(({ today, monday }) => today === monday))(
    'puts one millisecond before Monday 00:00 in $timeZone in the previous week (AC-1)',
    ({ timeZone, instant, monday }) => {
      const before = new Date(instant.getTime() - 1);
      const history = [entry(timeZone, '2000-01-03')];

      expect(weekOfInstant(history, before).weekStart).toBe(
        mondayOf(todayOf(history, before)),
      );
      expect(weekOfInstant(history, before).weekStart < monday).toBe(true);
      expect(weekOfInstant(history, instant).weekStart).toBe(monday);
    },
  );

  it('throws the constant Error before the first entry starts, with no fallback (AC-2)', () => {
    // Kyiv Monday 2026-03-16 00:00 is 2026-03-15T22:00:00Z.
    const history = [entry('Europe/Kyiv', '2026-03-16')];
    let caught: unknown;
    try {
      weekOfInstant(history, at('2026-03-15T21:59:59.999Z'));
    } catch (error) {
      caught = error;
    }

    expect((caught as Error).constructor).toBe(Error);
    expect((caught as Error).message).toBe(NO_ENTRY);
    expect(weekOfInstant(history, at('2026-03-15T22:00:00Z'))).toEqual({
      weekStart: '2026-03-16',
      timeZone: 'Europe/Kyiv',
    });
  });

  it('throws the constant Error for an empty history, naming no zone (AC-2)', () => {
    expect(() => weekOfInstant([], at('2026-03-16T00:00:00Z'))).toThrow(
      NO_ENTRY,
    );
  });

  it.each([
    [
      'east, New York still owns it',
      east,
      '2026-11-01T21:59:59.999Z',
      { weekStart: '2026-10-26', timeZone: 'America/New_York' },
    ],
    [
      'east, Kyiv owns it from its Monday 00:00',
      east,
      '2026-11-01T22:00:00Z',
      { weekStart: '2026-11-02', timeZone: 'Europe/Kyiv' },
    ],
    [
      'west gap, the earlier zone still owns it',
      west,
      '2026-11-02T02:00:00Z',
      { weekStart: '2026-11-02', timeZone: 'Europe/Kyiv' },
    ],
    [
      'west, one millisecond before the new start',
      west,
      '2026-11-02T04:59:59.999Z',
      { weekStart: '2026-11-02', timeZone: 'Europe/Kyiv' },
    ],
    [
      'west, the new zone owns it from its Monday 00:00',
      west,
      '2026-11-02T05:00:00Z',
      { weekStart: '2026-11-02', timeZone: 'America/New_York' },
    ],
  ])('%s (AC-4)', (_name, history, instant, expected) => {
    expect(weekOfInstant(history, at(instant))).toEqual(expected);
  });

  it('keeps the first entry answer for every instant before the new entry starts (AC-4)', () => {
    const instants = [
      '2026-10-26T04:00:00Z',
      '2026-10-30T23:30:00Z',
      '2026-11-01T21:59:59.999Z',
    ];
    for (const instant of instants) {
      expect(weekOfInstant(east, at(instant))).toEqual(
        weekOfInstant([east[0]!], at(instant)),
      );
    }
    for (const instant of [
      '2026-10-26T00:00:00Z',
      '2026-11-02T01:59:59.999Z',
    ]) {
      expect(weekOfInstant(west, at(instant))).toEqual(
        weekOfInstant([west[0]!], at(instant)),
      );
    }
  });

  it('does not depend on the order of the entries (AC-4)', () => {
    for (const history of [east, west]) {
      for (const instant of [
        '2026-10-30T23:30:00Z',
        '2026-11-01T22:00:00Z',
        '2026-11-02T02:00:00Z',
        '2026-11-02T22:30:00Z',
      ]) {
        expect(weekOfInstant([...history].reverse(), at(instant))).toEqual(
          weekOfInstant(history, at(instant)),
        );
      }
    }
  });

  it('agrees with the Monday of todayOf for every instant (AC-1, AC-4, D-05-07)', () => {
    const cases: [readonly TimeZoneEntry[], Date][] = [
      ...WEEK_VECTORS.map(
        ({ timeZone, monday, instant }): [readonly TimeZoneEntry[], Date] => [
          [entry(timeZone, monday)],
          instant,
        ],
      ),
      ...[
        '2026-10-30T23:30:00Z',
        '2026-11-01T21:59:59.999Z',
        '2026-11-01T22:00:00Z',
        '2026-11-02T02:00:00Z',
        '2026-11-02T04:59:59.999Z',
        '2026-11-02T05:00:00Z',
      ].flatMap((instant): [readonly TimeZoneEntry[], Date][] => [
        [east, at(instant)],
        [west, at(instant)],
      ]),
    ];
    for (const [history, instant] of cases) {
      expect(weekOfInstant(history, instant).weekStart).toBe(
        mondayOf(todayOf(history, instant)),
      );
    }
  });
});

describe('isMonday (AC-2, BR-018)', () => {
  it.each(['2026-03-16', '2024-02-26', '0001-01-01', '9999-12-20'])(
    'is true for the Monday %s (AC-2)',
    (date) => {
      expect(isMonday(date)).toBe(true);
    },
  );

  it.each([
    ['a Tuesday', '2026-03-17'],
    ['a Sunday', '2026-03-22'],
    ['an impossible date', '2026-02-30'],
    ['text', 'x'],
    ['empty', ''],
    ['a short month', '2026-3-16'],
    ['full-width digits', '２０２６-03-16'],
  ])('is false, without throwing, for %s (AC-2)', (_name, date) => {
    expect(isMonday(date)).toBe(false);
  });
});

describe('weekAfter (AC-3, BR-020 D40, ADR-017)', () => {
  it.each([
    ['zero weeks', '2026-03-16', 0, '2026-03-16'],
    ['four weeks', '2026-03-16', 4, '2026-04-13'],
    ['across the spring DST change', '2026-03-23', 1, '2026-03-30'],
    ['across the autumn DST change', '2026-10-26', 1, '2026-11-02'],
    ['across a year end', '2026-12-28', 1, '2027-01-04'],
    ['four weeks across a year end', '2026-12-28', 4, '2027-01-25'],
    ['across a leap day', '2024-02-26', 1, '2024-03-04'],
    ['across a non-leap February', '2023-02-27', 1, '2023-03-06'],
  ])('adds calendar weeks: %s (AC-3)', (_name, weekStart, count, expected) => {
    expect(weekAfter(weekStart, count)).toBe(expected);
  });
});

describe('weekKindOf (AC-1)', () => {
  it.each([
    ['past', '2026-03-09', '2026-03-16'],
    ['current', '2026-03-16', '2026-03-16'],
    ['future', '2026-03-23', '2026-03-16'],
    ['past', '0001-01-01', '2026-03-16'],
    ['future', '9999-12-20', '2026-03-16'],
  ])(
    'answers %s for %s against the current %s (AC-1)',
    (kind, week, current) => {
      expect(weekKindOf(week, current)).toBe(kind);
    },
  );
});

describe('firstWeekOf (US-07-01-api AC-4, A2, ADR-014)', () => {
  it('answers the week of the only entry (AC-4)', () => {
    expect(firstWeekOf([entry('UTC', '2026-03-16')])).toBe('2026-03-16');
  });

  it('answers the smallest effectiveFromWeek, whatever the order of the entries (AC-4)', () => {
    const history = [
      entry('Asia/Tokyo', '2026-06-01'),
      entry('Europe/Kyiv', '2026-03-09'),
      entry('UTC', '2026-11-02'),
    ];
    expect(firstWeekOf(history)).toBe('2026-03-09');
    expect(firstWeekOf([...history].reverse())).toBe('2026-03-09');
  });
});

describe('pastWeeksOf (US-08-01-api AC-1, AC-2, AC-3, AC-7, BR-018, BR-028)', () => {
  const NOW = at('2026-03-18T12:00:00Z'); // Wednesday of the week of 2026-03-16.
  const week = (weekStart: string, weekEnd: string, timeZone: string) => ({
    weekStart,
    weekEnd,
    timeZone,
  });
  const page = (before: string | null = null) => ({ before, take: 26 });

  // Kyiv Monday 2026-03-09 00:00 is 2026-03-08T22:00:00Z; the first week ends that instant.
  const kyiv = [entry('Europe/Kyiv', '2026-03-02')];

  it('lists no week at the last millisecond of the first Sunday, in the local zone (AC-3)', () => {
    expect(pastWeeksOf(kyiv, at('2026-03-08T21:59:59.999Z'), page())).toEqual({
      weeks: [],
      firstWeekEnd: '2026-03-08',
    });
  });

  it('lists the first week from the next Monday 00:00, in the local zone (AC-1)', () => {
    expect(pastWeeksOf(kyiv, at('2026-03-08T22:00:00Z'), page())).toEqual({
      weeks: [week('2026-03-02', '2026-03-08', 'Europe/Kyiv')],
      firstWeekEnd: '2026-03-08',
    });
  });

  it('keeps the old zone before a change and the new one from its week on (AC-2)', () => {
    const history = [
      entry('Europe/Kyiv', '2026-02-16'),
      entry('Asia/Tokyo', '2026-03-02'),
    ];

    expect(pastWeeksOf(history, NOW, page()).weeks).toEqual([
      week('2026-03-09', '2026-03-15', 'Asia/Tokyo'),
      week('2026-03-02', '2026-03-08', 'Asia/Tokyo'),
      week('2026-02-23', '2026-03-01', 'Europe/Kyiv'),
      week('2026-02-16', '2026-02-22', 'Europe/Kyiv'),
    ]);
  });

  const utc = [entry('UTC', '2026-03-02')];

  it.each(['2026-03-16', '2026-03-23', '9999-12-27'])(
    'starts at the week before the current one for the cursor Monday %s (AC-7)',
    (before) => {
      expect(pastWeeksOf(utc, NOW, page(before))).toEqual({
        weeks: [
          week('2026-03-09', '2026-03-15', 'UTC'),
          week('2026-03-02', '2026-03-08', 'UTC'),
        ],
        firstWeekEnd: '2026-03-08',
      });
    },
  );

  it.each(['2026-03-02', '2026-02-23', '0001-01-01'])(
    'lists no week and still gives the first week end for the cursor Monday %s (AC-7)',
    (before) => {
      expect(pastWeeksOf(utc, NOW, page(before))).toEqual({
        weeks: [],
        firstWeekEnd: '2026-03-08',
      });
    },
  );
});
