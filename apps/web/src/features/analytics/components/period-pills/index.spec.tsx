import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PeriodPills } from './index';

const url = vi.hoisted(() => ({ query: '' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(url.query),
}));

const LABELS = {
  en: { nav: 'Period', current: 'Current Week', previous: 'Previous Week' },
  uk: { nav: 'Період', current: 'Поточний тиждень', previous: 'Попередній тиждень' },
} as const;

describe('PeriodPills (AC-1)', () => {
  it.each(['en', 'uk'] as const)('is a named nav of two links in %s (AC-1)', (locale) => {
    url.query = '';
    renderWithI18n(<PeriodPills />, locale);

    const nav = screen.getByRole('navigation', { name: LABELS[locale].nav });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      [LABELS[locale].current, `/${locale}/dashboard?period=current`],
      [LABELS[locale].previous, `/${locale}/dashboard?period=previous`],
    ]);
  });

  it.each([
    ['', 'Current Week'],
    ['period=current', 'Current Week'],
    ['period=previous', 'Previous Week'],
    ['period=next', 'Current Week'],
    ['period=previous&period=previous', 'Current Week'],
  ])('selects one pill for the query "%s" (AC-1, AC-7)', (query, name) => {
    url.query = query;
    renderWithI18n(<PeriodPills />);

    const selected = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(selected.map((link) => link.textContent)).toEqual([name]);
  });
});
