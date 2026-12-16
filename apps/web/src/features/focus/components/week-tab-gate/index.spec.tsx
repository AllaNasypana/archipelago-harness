import { render, screen, within } from '@testing-library/react';
import { TestProviders } from '@/test/render-with-i18n';
import { weekView } from '@/test/fixtures/week-view';
import { requireWeekView } from '../../utils/require-week-view';
import { WeekTabGate } from './index';

vi.mock('../../utils/require-week-view', () => ({ requireWeekView: vi.fn() }));
vi.mock('../week-load-error', () => ({ WeekLoadError: () => <p>load-error</p> }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const read = vi.mocked(requireWeekView);
const props = (locale: string, query: Record<string, string | string[] | undefined> = {}) => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve(query),
});
const BEYOND = {
  kind: 'future',
  plannable: false,
  weekStart: '2027-01-11',
  weekEnd: '2027-01-17',
} as const;
const HEADINGS = {
  en: { plan: 'Weekly Plan', comparison: 'Planned vs Actual', history: 'Version History' },
  uk: { plan: 'Тижневий план', comparison: 'Заплановано й фактично', history: 'Історія версій' },
} as const;

async function show(locale: 'en' | 'uk', query: Record<string, string | string[] | undefined>) {
  const element = await WeekTabGate(props(locale, query));
  return render(<TestProviders locale={locale}>{element}</TestProviders>);
}

beforeEach(() => {
  read.mockReset().mockResolvedValue(weekView());
});

describe('WeekTabGate (US-06-19-web AC-5, AC-6, AC-7)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the section card of each tab with the heading only in %s (AC-6)',
    async (locale) => {
      for (const tab of ['plan', 'comparison', 'history'] as const) {
        const { container, unmount } = await show(locale, { tab });

        expect(
          screen.getByRole('heading', { level: 2, name: HEADINGS[locale][tab] }),
        ).toBeVisible();
        expect(container.querySelector('.card.section-card')).toBeInTheDocument();
        expect(container.querySelectorAll('h2')).toHaveLength(1);
        expect(screen.queryByText('load-error')).toBeNull();
        unmount();
      }
    },
  );

  it('reads the week view of the locale, week and tab, Plan by default (AC-1, AC-6)', async () => {
    await show('uk', { week: '2026-11-23' });

    expect(read).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-23', 'plan');
    expect(screen.getByRole('heading', { level: 2, name: 'Тижневий план' })).toBeVisible();
  });

  it('shows Plan for an unknown or repeated tab (AC-6)', async () => {
    const { unmount } = await show('en', { tab: 'x' });
    expect(screen.getByRole('heading', { name: 'Weekly Plan' })).toBeVisible();
    unmount();

    await show('en', { tab: ['history', 'comparison'] });
    expect(screen.getByRole('heading', { name: 'Weekly Plan' })).toBeVisible();
  });

  it.each([
    [
      'en',
      'This week is not open for planning yet',
      'You can plan the current week and up to 4 weeks ahead.',
      'Go to the current week',
      '/en/weekly-focus?week=2026-11-23',
    ],
    [
      'uk',
      'Цей тиждень ще не відкрито для планування',
      'Планувати можна поточний тиждень і до 4 тижнів наперед.',
      'Перейти до поточного тижня',
      '/uk/weekly-focus?week=2026-11-23',
    ],
  ] as const)(
    'shows the beyond block on Plan in %s, with a link to the current week (AC-5)',
    async (locale, title, text, link, href) => {
      read.mockResolvedValue(weekView(BEYOND));

      await show(locale, { week: '2027-01-11' });

      expect(screen.getByText(title)).toBeVisible();
      expect(screen.getByText(text)).toBeVisible();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href);
      expect(screen.queryByText('Not Found')).toBeNull();
    },
  );

  it.each(['comparison', 'history'] as const)(
    'shows the beyond block on no tab but Plan: %s (AC-5)',
    async (tab) => {
      read.mockResolvedValue(weekView(BEYOND));

      await show('en', { week: '2027-01-11', tab });

      expect(screen.queryByText('This week is not open for planning yet')).toBeNull();
      expect(screen.getByRole('heading', { level: 2 })).toBeVisible();
    },
  );

  it.each([
    ['the current week', {}],
    ['a past week', { kind: 'past', plannable: false }],
    ['a plannable future week', { kind: 'future' }],
  ] as const)('shows no beyond block for %s (AC-5)', async (_name, patch) => {
    read.mockResolvedValue(weekView(patch));

    await show('en', {});

    expect(screen.queryByText('This week is not open for planning yet')).toBeNull();
  });

  it.each([
    ['plan', 'Weekly Plan'],
    ['history', 'Version History'],
  ] as const)(
    'keeps the %s card heading and shows the Load error inside it when the week could not be read (AC-7)',
    async (tab, heading) => {
      read.mockResolvedValue(null);

      const { container } = await show('en', { tab });

      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeVisible();
      expect(container.querySelector('.card.section-card')).toBeInTheDocument();
      expect(
        within(container.querySelector('.card.section-card') as HTMLElement).getByText(
          'load-error',
        ),
      ).toBeVisible();
    },
  );
});
