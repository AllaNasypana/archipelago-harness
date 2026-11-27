import { editReturnTarget } from './edit-return-target';

type Query = Record<string, string | string[] | undefined>;

describe('editReturnTarget', () => {
  it.each(['en', 'uk'] as const)(
    'returns to the Active list for from=list in %s (AC-3)',
    (locale) => {
      expect(editReturnTarget(locale, 'p-1', { from: 'list' })).toEqual({
        href: `/${locale}/projects`,
        toList: true,
      });
    },
  );

  it.each(['en', 'uk'] as const)(
    'returns to the All list for from=list&status=all in %s (AC-3)',
    (locale) => {
      expect(editReturnTarget(locale, 'p-1', { from: 'list', status: 'all' })).toEqual({
        href: `/${locale}/projects?status=all`,
        toList: true,
      });
    },
  );

  it('returns to the Active list for status=archived (AC-3)', () => {
    expect(editReturnTarget('en', 'p-1', { from: 'list', status: 'archived' })).toEqual({
      href: '/en/projects',
      toList: true,
    });
  });

  it.each<[string, Query]>([
    ['no query', {}],
    ['from=x', { from: 'x' }],
    ['status without from', { status: 'all' }],
    ['from=//evil.example', { from: '//evil.example' }],
    ['from=https://evil.example', { from: 'https://evil.example' }],
    ['from as an array', { from: ['list', 'list'] }],
  ])('returns to Details for %s (AC-3)', (_name, query) => {
    expect(editReturnTarget('uk', 'p-9', query)).toEqual({
      href: '/uk/projects/p-9',
      toList: false,
    });
  });

  it('ignores an unknown status and keeps the Active list (AC-3)', () => {
    expect(editReturnTarget('en', 'p-1', { from: 'list', status: 'x' })).toEqual({
      href: '/en/projects',
      toList: true,
    });
  });
});
