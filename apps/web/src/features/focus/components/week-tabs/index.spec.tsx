import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import { TestProviders } from '@/test/render-with-i18n';
import { WeekTabs } from './index';

let search = '';
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
// A plain anchor: a click in jsdom must not start a real navigation.
vi.mock('next/link', () => ({
  default: ({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Link props the anchor must not receive
    scroll,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- same
    prefetch,
    onClick,
    children,
    ...rest
  }: {
    scroll?: boolean;
    prefetch?: boolean;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    children: ReactNode;
  }) => (
    <a
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

const NAMES = {
  en: { nav: 'Weekly Focus sections', tabs: ['Plan', 'Comparison', 'History'] },
  uk: { nav: 'Розділи тижневого фокусу', tabs: ['План', 'Порівняння', 'Історія'] },
} as const;

function setup(query: string, locale: Locale = 'en') {
  search = query;
  return render(
    <TestProviders locale={locale}>
      <WeekTabs />
    </TestProviders>,
  );
}
const current = () =>
  screen.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page');

describe('WeekTabs (US-06-19-web AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'is a nav named for the page with Plan, Comparison and History in %s (AC-6)',
    (locale) => {
      setup('?week=2026-11-23', locale);

      const nav = screen.getByRole('navigation', { name: NAMES[locale].nav });
      expect(nav).toBeVisible();
      expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(
        NAMES[locale].tabs,
      );
    },
  );

  it.each([
    ['', 'Plan'],
    ['?tab=plan', 'Plan'],
    ['?tab=comparison', 'Comparison'],
    ['?tab=history', 'History'],
    ['?week=2026-11-23&tab=history', 'History'],
  ])('selects the tab of %j with aria-current page, and only that one (AC-6)', (query, name) => {
    setup(query);

    expect(current().map((link) => link.textContent)).toEqual([name]);
  });

  it.each(['?tab=summary', '?tab=History', '?tab=', '?tab=history&tab=comparison'])(
    'selects Plan for %s, with no redirect (AC-6)',
    (query) => {
      setup(query);

      expect(current().map((link) => link.textContent)).toEqual(['Plan']);
    },
  );

  it('links the tabs keeping the week, Plan without a tab (AC-6)', () => {
    setup('?week=2026-11-23&tab=history');

    expect(screen.getByRole('link', { name: 'Plan' })).toHaveAttribute(
      'href',
      '/en/weekly-focus?week=2026-11-23',
    );
    expect(screen.getByRole('link', { name: 'Comparison' })).toHaveAttribute(
      'href',
      '/en/weekly-focus?week=2026-11-23&tab=comparison',
    );
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
      'href',
      '/en/weekly-focus?week=2026-11-23&tab=history',
    );
  });

  it('links the tabs without a week when the URL has none, with the locale prefix (AC-6)', () => {
    setup('', 'uk');

    expect(screen.getByRole('link', { name: 'План' })).toHaveAttribute('href', '/uk/weekly-focus');
    expect(screen.getByRole('link', { name: 'Порівняння' })).toHaveAttribute(
      'href',
      '/uk/weekly-focus?tab=comparison',
    );
  });

  it('drops a week that is not a date from the links (AC-2)', () => {
    setup('?week=abc&tab=history');

    expect(screen.getByRole('link', { name: 'Comparison' })).toHaveAttribute(
      'href',
      '/en/weekly-focus?tab=comparison',
    );
  });

  it('is not a tablist: the links are the page navigation (AC-6)', () => {
    setup('');

    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('does nothing on a click on the selected tab but keep it selected (AC-6)', async () => {
    setup('?week=2026-11-23');

    await userEvent.setup().click(screen.getByRole('link', { name: 'Plan' }));

    expect(current().map((link) => link.textContent)).toEqual(['Plan']);
  });
});
