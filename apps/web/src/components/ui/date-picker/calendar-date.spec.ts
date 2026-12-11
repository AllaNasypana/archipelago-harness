import { clampMonth, isoYear, toIsoDate, toUtcDate, yearRange } from './calendar-date';

const ZONES = ['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC'];

describe('toUtcDate and toIsoDate (AC-1, R4)', () => {
  it.each(['2026-11-28', '0050-01-01', '0001-01-01', '9999-12-31', '2024-02-29'])(
    'maps %s to UTC midnight and back',
    (iso) => {
      const date = toUtcDate(iso);

      expect(date.getUTCHours() + date.getUTCMinutes() + date.getUTCSeconds()).toBe(0);
      expect(toIsoDate(date)).toBe(iso);
    },
  );

  it('keeps year 50 as year 50, not 1950 (two-digit-year trap)', () => {
    expect(toUtcDate('0050-01-01').getUTCFullYear()).toBe(50);
  });

  it.each(ZONES)('gives the same day under the process time zone %s', (zone) => {
    vi.stubEnv('TZ', zone);
    try {
      expect(toUtcDate('2026-03-01').getTime()).toBe(Date.UTC(2026, 2, 1));
      expect(toIsoDate(new Date(Date.UTC(2026, 2, 1)))).toBe('2026-03-01');
      expect(toIsoDate(toUtcDate('2026-12-31'))).toBe('2026-12-31');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('isoYear (AC-1)', () => {
  it.each([
    [50, '0050'],
    [1, '0001'],
    [2026, '2026'],
    [9999, '9999'],
  ])('writes %i as %s', (year, text) => {
    expect(isoYear(year)).toBe(text);
  });
});

describe('yearRange (AC-1)', () => {
  it('lists the year ± span, ascending', () => {
    const years = yearRange(2026, 100);

    expect(years).toHaveLength(201);
    expect(years[0]).toBe(1926);
    expect(years.at(-1)).toBe(2126);
    expect(years).toContain(2026);
  });

  it.each([
    [50, 100, 1, 150],
    [1, 100, 1, 101],
    [9990, 100, 9890, 9999],
    [9999, 5, 9994, 9999],
  ])('clamps %i ± %i into 1–9999: %i … %i', (year, span, first, last) => {
    const years = yearRange(year, span);

    expect(years[0]).toBe(first);
    expect(years.at(-1)).toBe(last);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it('lists only the year for a span of 0', () => {
    expect(yearRange(2026, 0)).toEqual([2026]);
  });
});

describe('clampMonth (AC-1, AC-5): the month of the result, `YYYY-MM`', () => {
  const month = (iso: string, min?: string, max?: string) => clampMonth(iso, min, max).slice(0, 7);

  it.each([
    ['2026-03-15', '2026-05-10', '2026-09-20', '2026-05'],
    ['2026-12-01', '2026-05-10', '2026-09-20', '2026-09'],
    ['2026-07-31', '2026-05-10', '2026-09-20', '2026-07'],
    ['2026-05-01', '2026-05-10', '2026-09-20', '2026-05'],
    ['2026-09-30', '2026-05-10', '2026-09-20', '2026-09'],
    ['2025-12-31', '2026-01-01', undefined, '2026-01'],
    ['2030-01-01', undefined, '2026-01-31', '2026-01'],
    ['2030-01-01', undefined, undefined, '2030-01'],
  ])('clamps %s into %s … %s to %s', (iso, min, max, expected) => {
    expect(month(iso, min, max)).toBe(expected);
  });
});
