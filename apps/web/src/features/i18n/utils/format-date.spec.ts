import { formatCalendarDate } from './format-date';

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
