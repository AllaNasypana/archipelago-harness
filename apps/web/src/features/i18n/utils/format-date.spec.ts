import {
  formatCalendarDate,
  formatCalendarDay,
  formatCalendarRange,
  formatCalendarYear,
  formatDateTime,
  formatMonthName,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekdayShort,
} from './format-date';

const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatCalendarDate', () => {
  it.each([
    ['en', 'Nov 23, 2026'],
    ['uk', '23 лист. 2026 р.'],
  ] as const)('formats 2026-11-23 for %s as %s (AC-5)', (locale, expected) => {
    expect(plain(formatCalendarDate(locale, '2026-11-23'))).toBe(expected);
  });

  it.each([
    ['2026-01-05', 'Jan 5, 2026', '5 січ. 2026 р.'],
    ['2026-12-31', 'Dec 31, 2026', '31 груд. 2026 р.'],
  ])('keeps the day of %s, with no shift to the neighbour day (AC-5)', (iso, en, uk) => {
    expect(plain(formatCalendarDate('en', iso))).toBe(en);
    expect(plain(formatCalendarDate('uk', iso))).toBe(uk);
  });

  it.each(['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC'])(
    'does not depend on the process time zone %s (AC-5)',
    (zone) => {
      vi.stubEnv('TZ', zone);
      try {
        expect(plain(formatCalendarDate('en', '2026-03-01'))).toBe('Mar 1, 2026');
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );
});

describe('DatePicker styles (AC-1, ADR-020)', () => {
  const styles = [
    ['formatMonthName', formatMonthName, 'November', 'листопад'],
    ['formatCalendarYear', formatCalendarYear, '2026', '2026'],
    ['formatMonthYear', formatMonthYear, 'November 2026', 'листопад 2026 р.'],
    ['formatWeekdayShort', formatWeekdayShort, 'Sat', 'сб'],
    ['formatWeekdayLong', formatWeekdayLong, 'Saturday', 'субота'],
    [
      'formatCalendarDay',
      formatCalendarDay,
      'Saturday, November 28, 2026',
      'субота, 28 листопада 2026 р.',
    ],
  ] as const;

  it.each(styles)('%s formats 2026-11-28 in en and uk', (_name, format, en, uk) => {
    expect(plain(format('en', '2026-11-28'))).toBe(en);
    expect(plain(format('uk', '2026-11-28'))).toBe(uk);
  });

  it.each(styles)('%s keeps the day under every process time zone', (_name, format, en) => {
    for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
      vi.stubEnv('TZ', zone);
      try {
        expect(plain(format('en', '2026-11-28'))).toBe(en);
      } finally {
        vi.unstubAllEnvs();
      }
    }
  });

  it('keeps the first and last day of a month in its own month', () => {
    expect(plain(formatMonthName('en', '2026-12-31'))).toBe('December');
    expect(plain(formatMonthName('en', '2026-01-01'))).toBe('January');
  });
});

describe('formatCalendarRange (US-04-06-web AC-7, ADR-020)', () => {
  it.each([
    ['2026-11-23', '2026-11-29', 'Nov 23 – 29, 2026', '23–29 лист. 2026 р.'],
    ['2026-11-09', '2026-11-28', 'Nov 9 – 28, 2026', '9–28 лист. 2026 р.'],
    ['2026-11-30', '2026-12-06', 'Nov 30 – Dec 6, 2026', '30 лист. – 6 груд. 2026 р.'],
    ['2026-12-28', '2027-01-03', 'Dec 28, 2026 – Jan 3, 2027', '28 груд. 2026 – 3 січ. 2027 рр.'],
    ['2026-11-28', '2026-11-28', 'Nov 28, 2026', '28 лист. 2026 р.'],
  ])('formats %s – %s in en and uk (AC-7)', (from, to, en, uk) => {
    expect(plain(formatCalendarRange('en', from, to))).toBe(en);
    expect(plain(formatCalendarRange('uk', from, to))).toBe(uk);
  });

  it('keeps the days under every process time zone (AC-7)', () => {
    for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
      vi.stubEnv('TZ', zone);
      try {
        expect(plain(formatCalendarRange('en', '2026-11-23', '2026-11-29'))).toBe(
          'Nov 23 – 29, 2026',
        );
      } finally {
        vi.unstubAllEnvs();
      }
    }
  });

  it.each([
    ['en', '2026-11-23', '2026-11-29', 'Nov 23 – 29, 2026'],
    ['uk', '2026-12-01', '2026-12-13', '1–13 груд. 2026 р.'],
    ['uk', '2026-12-28', '2027-01-03', '28 груд. 2026 – 3 січ. 2027 рр.'],
  ] as const)(
    'gives plain spaces only for the real %s ICU output of %s – %s (hydration)',
    (locale, from, to, expected) => {
      expect(formatCalendarRange(locale, from, to)).toBe(expected);
    },
  );

  describe('with the spaces an ICU version gives (hydration)', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each([
      ['en', 'Nov 23\u2009–\u200929, 2026', 'Nov 23 – 29, 2026'],
      ['en', 'Nov 23\u00a0–\u00a029, 2026', 'Nov 23 – 29, 2026'],
      ['en', 'Nov\u202f30 –\u2009Dec\u00a06, 2026', 'Nov 30 – Dec 6, 2026'],
      ['uk', '1–13 груд. 2026\u202fр.', '1–13 груд. 2026 р.'],
      ['uk', '30 лист.\u2009–\u20096 груд. 2026\u202fр.', '30 лист. – 6 груд. 2026 р.'],
      ['uk', '23–29\u00a0лист.\u00a02026\u00a0р.', '23–29 лист. 2026 р.'],
    ] as const)('turns the %s range %j into %j', (locale, icu, expected) => {
      vi.spyOn(Intl.DateTimeFormat.prototype, 'formatRange').mockReturnValue(icu);
      expect(formatCalendarRange(locale, '2026-11-23', '2026-11-29')).toBe(expected);
    });
  });
});

describe('formatCalendarDate with the spaces an ICU version gives (hydration)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['en', 'Nov\u202f28,\u20092026', 'Nov 28, 2026'],
    ['en', 'Nov\u00a028, 2026', 'Nov 28, 2026'],
    ['uk', '28 лист. 2026\u202fр.', '28 лист. 2026 р.'],
    ['uk', '28\u2009лист.\u00a02026 р.', '28 лист. 2026 р.'],
  ] as const)('turns the %s date %j into %j', (locale, icu, expected) => {
    // `format` is a getter that returns a bound function (ECMA-402); the lib types it as a method.
    const prototype = Intl.DateTimeFormat.prototype as unknown as { format: unknown };
    vi.spyOn(prototype, 'format', 'get').mockReturnValue(() => icu);
    expect(formatCalendarDate(locale, '2026-11-28')).toBe(expected);
  });

  it.each([
    ['en', 'Nov 28, 2026'],
    ['uk', '28 лист. 2026 р.'],
  ] as const)('gives plain spaces only for the real %s ICU output', (locale, expected) => {
    expect(formatCalendarDate(locale, '2026-11-28')).toBe(expected);
  });
});

describe('formatDateTime (US-05-04-web AC-1, ADR-020)', () => {
  const INSTANT = '2026-11-27T16:42:00.000Z';

  it.each([
    ['en', 'Europe/Kyiv', 'Nov 27, 2026, 6:42 PM'],
    ['uk', 'Europe/Kyiv', '27 лист. 2026 р., 18:42'],
    ['en', 'America/New_York', 'Nov 27, 2026, 11:42 AM'],
    ['uk', 'America/New_York', '27 лист. 2026 р., 11:42'],
  ] as const)('formats the instant in %s for %s as %s (AC-1)', (locale, timeZone, expected) => {
    expect(formatDateTime(locale, INSTANT, timeZone)).toBe(expected);
  });

  it('reads the instant in the given zone, not the browser zone: the day can differ (AC-1)', () => {
    expect(formatDateTime('en', '2026-11-27T23:30:00.000Z', 'Europe/Kyiv')).toBe(
      'Nov 28, 2026, 1:30 AM',
    );
    expect(formatDateTime('en', '2026-11-27T23:30:00.000Z', 'Pacific/Kiritimati')).toBe(
      'Nov 28, 2026, 1:30 PM',
    );
  });

  describe('with the spaces an ICU version gives (hydration)', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each([
      ['en', 'Nov\u202f27,\u20092026, 6:42\u202fPM', 'Nov 27, 2026, 6:42 PM'],
      ['uk', '27 лист. 2026\u202fр., 18:42', '27 лист. 2026 р., 18:42'],
    ] as const)('turns the %s text %j into %j (AC-1)', (locale, icu, expected) => {
      const prototype = Intl.DateTimeFormat.prototype as unknown as { format: unknown };
      vi.spyOn(prototype, 'format', 'get').mockReturnValue(() => icu);
      expect(formatDateTime(locale, INSTANT, 'Europe/Kyiv')).toBe(expected);
    });
  });
});
