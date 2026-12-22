import { formatList } from './format-list';

const ITEMS = ['A', 'B', 'C', 'D', 'E'];

describe('formatList (US-06-21-web AC-1, AC-2, ADR-020)', () => {
  it.each([
    ['en', 1, 'A'],
    ['en', 2, 'A and B'],
    ['en', 3, 'A, B, and C'],
    ['en', 5, 'A, B, C, D, and E'],
    ['uk', 1, 'A'],
    ['uk', 2, 'A і B'],
    ['uk', 3, 'A, B і C'],
    ['uk', 5, 'A, B, C, D і E'],
  ] as const)('joins %s items %i as a long conjunction (AC-1, AC-2)', (locale, count, expected) => {
    expect(formatList(locale, ITEMS.slice(0, count))).toBe(expected);
  });

  it.each(['en', 'uk'] as const)(
    'returns only plain spaces, whatever the items or ICU emit in %s (AC-1, AC-2)',
    (locale) => {
      const text = formatList(locale, ['1\u{202f}2', '3\u{a0}4', '5\u{2009}6']);

      expect(text).not.toMatch(/[^\S ]/);
      expect(text).toContain('1 2');
      expect(text).toContain('3 4');
    },
  );
});
