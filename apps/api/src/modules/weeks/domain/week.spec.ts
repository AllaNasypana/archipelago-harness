import { WEEK_VECTORS } from '../../../../test/support/week-vectors.js';
import { todayOf, weekContaining, type TimeZoneEntry } from './week.js';

const NO_ENTRY = 'weeks: no timezone entry for the instant';
const at = (iso: string) => new Date(iso);
const entry = (timeZone: string, effectiveFromWeek: string): TimeZoneEntry => ({
  timeZone,
  effectiveFromWeek,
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
