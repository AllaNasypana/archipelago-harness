import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useProjectStatusFilter } from './use-project-status-filter';

let search = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));

const wrapper = (locale: Locale) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    );
  };

function filterFor(query: string, locale: Locale = 'en') {
  search = query;
  return renderHook(() => useProjectStatusFilter(), { wrapper: wrapper(locale) }).result.current;
}

describe('useProjectStatusFilter', () => {
  it.each([
    ['', 'active'],
    ['status=active', 'active'],
    ['status=archived', 'archived'],
    ['status=all', 'all'],
    ['status=', 'active'],
    ['status=Archived', 'active'],
    ['status=deleted', 'active'],
    ['status=archived&status=all', 'active'],
    ['status=all&cursor=x', 'all'],
  ])('reads "%s" as %s (AC-2)', (query, status) => {
    expect(filterFor(query).status).toBe(status);
  });

  it('returns the three pills in order with one selected (AC-2, AC-3)', () => {
    const { pills } = filterFor('status=archived');

    expect(pills.map((pill) => pill.value)).toEqual(['active', 'archived', 'all']);
    expect(pills.map((pill) => pill.selected)).toEqual([false, true, false]);
  });

  it('selects Active, not the last value, for a repeated status (AC-2)', () => {
    const { pills } = filterFor('status=archived&status=all');

    expect(pills.filter((pill) => pill.selected).map((pill) => pill.value)).toEqual(['active']);
  });

  it.each([
    ['en', ['/en/projects', '/en/projects?status=archived', '/en/projects?status=all']],
    ['uk', ['/uk/projects', '/uk/projects?status=archived', '/uk/projects?status=all']],
  ] as const)('builds %s hrefs with the locale prefix (AC-2)', (locale, hrefs) => {
    expect(filterFor('', locale).pills.map((pill) => pill.href)).toEqual(hrefs);
  });
});
