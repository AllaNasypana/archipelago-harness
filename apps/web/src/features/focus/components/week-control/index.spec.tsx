import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { formatCalendarRange, type Locale } from '@/features/i18n';
import { TestProviders } from '@/test/render-with-i18n';
import { weekView } from '@/test/fixtures/week-view';
import type { WeeklyFocusTab } from '../../types';
import { WeekControl } from './index';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/en/weekly-focus',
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

const PAST = weekView({
  kind: 'past',
  plannable: false,
  weekStart: '2026-11-09',
  weekEnd: '2026-11-15',
  previousWeekStart: '2026-11-02',
  nextWeekStart: '2026-11-16',
});
const LAST = weekView({
  kind: 'future',
  weekStart: '2026-12-21',
  weekEnd: '2026-12-27',
  previousWeekStart: '2026-12-14',
  nextWeekStart: '2026-12-28',
});
const TEXT = {
  en: {
    group: 'Week',
    previous: 'Previous week',
    next: 'Next week',
    current: 'Go to the current week',
    limit: 'You can plan up to 4 weeks ahead.',
  },
  uk: {
    group: 'Тиждень',
    previous: 'Попередній тиждень',
    next: 'Наступний тиждень',
    current: 'Перейти до поточного тижня',
    limit: 'Планувати можна до 4 тижнів наперед.',
  },
} as const;

type View = ReturnType<typeof weekView>;
function setup(view: View = weekView(), tab: WeeklyFocusTab = 'plan', locale: Locale = 'en') {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  render(
    <TestProviders locale={locale}>
      <WeekControl view={view} tab={tab} />
    </TestProviders>,
  );
  return { user };
}
const step = (name: string) => screen.getByRole('link', { name });
const range = (locale: Locale, view: View) =>
  formatCalendarRange(locale, view.weekStart, view.weekEnd);
const rangeButton = () =>
  screen.getByRole('button', { name: /^(Choose a week|Вибір тижня):/, hidden: true });
const calendar = () => screen.findByRole('dialog', { name: /^(Choose a week|Вибір тижня)$/ });
const day = (name: RegExp) => screen.getByRole('button', { name });
const isDisabled = (el: HTMLElement) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;

beforeEach(() => {
  push.mockReset();
});

describe('WeekControl links (US-06-19-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'is a group named Week with Previous and Next in %s (AC-3)',
    (locale) => {
      setup(weekView(), 'plan', locale);

      const group = screen.getByRole('group', { name: TEXT[locale].group });
      expect(within(group).getByRole('link', { name: TEXT[locale].previous })).toBeVisible();
      expect(within(group).getByRole('link', { name: TEXT[locale].next })).toBeVisible();
      expect(within(group).getByRole('button', { name: /:/, hidden: true })).toBe(rangeButton());
    },
  );

  it.each([
    ['plan', ''],
    ['comparison', '&tab=comparison'],
    ['history', '&tab=history'],
  ] as const)(
    'links Previous and Next to the neighbours, the %s tab kept (AC-3)',
    (tab, suffix) => {
      setup(weekView(), tab);

      expect(step('Previous week')).toHaveAttribute(
        'href',
        `/en/weekly-focus?week=2026-11-16${suffix}`,
      );
      expect(step('Next week')).toHaveAttribute(
        'href',
        `/en/weekly-focus?week=2026-11-30${suffix}`,
      );
    },
  );

  it('prefixes the locale of the page (AC-3)', () => {
    setup(PAST, 'plan', 'uk');

    expect(step('Попередній тиждень')).toHaveAttribute('href', '/uk/weekly-focus?week=2026-11-02');
    expect(step('Наступний тиждень')).toHaveAttribute('href', '/uk/weekly-focus?week=2026-11-16');
  });

  it('has no Go to the current week link on the current week (AC-3)', () => {
    setup(weekView());

    expect(screen.queryByRole('link', { name: 'Go to the current week' })).toBeNull();
  });

  it.each([
    ['a past week', PAST],
    ['a future week', weekView({ kind: 'future', weekStart: '2026-12-07', weekEnd: '2026-12-13' })],
  ])('links Go to the current week from %s, the tab kept (AC-3)', (_name, view) => {
    setup(view, 'history');

    expect(step('Go to the current week')).toHaveAttribute(
      'href',
      '/en/weekly-focus?week=2026-11-23&tab=history',
    );
  });

  it.each(['en', 'uk'] as const)('names Go to the current week in %s (AC-3)', (locale) => {
    setup(PAST, 'plan', locale);

    expect(step(TEXT[locale].current)).toHaveAttribute(
      'href',
      `/${locale}/weekly-focus?week=2026-11-23`,
    );
  });

  it.each([
    ['the last plannable week', LAST],
    [
      'a week beyond the range',
      weekView({
        kind: 'future',
        plannable: false,
        weekStart: '2027-01-11',
        weekEnd: '2027-01-17',
        previousWeekStart: '2027-01-04',
        nextWeekStart: '2027-01-18',
      }),
    ],
    [
      'a week with no next Monday',
      weekView({ kind: 'future', weekStart: '2026-12-07', nextWeekStart: null }),
    ],
  ])(
    'disables Next on %s: aria-disabled, no href, described by the limit (AC-3)',
    (_name, view) => {
      setup(view);

      const next = step('Next week');
      expect(next).toHaveAttribute('aria-disabled', 'true');
      expect(next).not.toHaveAttribute('href');
      expect(next).not.toHaveAttribute('tabindex');
      expect(next).toHaveAccessibleDescription(TEXT.en.limit);
    },
  );

  it('describes the disabled Next in uk (AC-3)', () => {
    setup(LAST, 'plan', 'uk');

    expect(step('Наступний тиждень')).toHaveAccessibleDescription(TEXT.uk.limit);
  });

  it('keeps Next enabled and undescribed below the last plannable week (AC-3)', () => {
    setup(weekView());

    expect(step('Next week')).not.toHaveAttribute('aria-disabled');
    expect(step('Next week')).not.toHaveAccessibleDescription(TEXT.en.limit);
  });

  it('disables Previous only when the api names no previous Monday (AC-3)', () => {
    setup(weekView({ previousWeekStart: null }));

    const previous = step('Previous week');
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(previous).not.toHaveAttribute('href');
    expect(step('Next week')).toHaveAttribute('href');
  });

  it('does not navigate when a disabled arrow is clicked (AC-3)', async () => {
    const { user } = setup(LAST);

    await user.click(step('Next week'));

    expect(push).not.toHaveBeenCalled();
  });
});

describe('WeekControl range button (US-06-19-web AC-1, AC-4)', () => {
  it.each(['en', 'uk'] as const)('names the week of the view in %s (AC-1)', (locale) => {
    setup(PAST, 'plan', locale);

    expect(rangeButton()).toHaveAccessibleName(
      `${locale === 'en' ? 'Choose a week' : 'Вибір тижня'}: ${range(locale, PAST)}`,
    );
  });

  it('opens a calendar on the month of the week with its limit stated (AC-4)', async () => {
    const { user } = setup(weekView());

    await user.click(rangeButton());

    const panel = await calendar();
    expect(within(panel).getByRole('grid')).toHaveAccessibleName('November 2026');
    expect(within(panel).getByText(TEXT.en.limit)).toBeVisible();
    expect(within(panel).getByRole('button', { name: 'This week' })).toBeVisible();
  });

  it('dims the days after the last plannable Sunday and not the earlier ones (AC-4)', async () => {
    const { user } = setup(
      weekView({ kind: 'future', plannable: false, lastPlannableWeekEnd: '2026-11-22' }),
    );

    await user.click(rangeButton());
    await calendar();

    expect(isDisabled(day(/November 22, 2026/))).toBe(false);
    expect(isDisabled(day(/November 24, 2026/))).toBe(true);
    expect(isDisabled(day(/November 1, 2026/))).toBe(false);
  });

  it('pushes the chosen day, which the server corrects, keeping the tab (AC-4)', async () => {
    const { user } = setup(weekView(), 'history');
    await user.click(rangeButton());
    await calendar();

    await user.click(day(/November 18, 2026/));

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/weekly-focus?week=2026-11-18&tab=history');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('pushes a Plan day with no tab and the locale prefix (AC-4)', async () => {
    const { user } = setup(weekView(), 'plan', 'uk');
    await user.click(rangeButton());
    await screen.findByRole('dialog');

    await user.click(day(/18 листопада 2026/));

    expect(push).toHaveBeenCalledExactlyOnceWith('/uk/weekly-focus?week=2026-11-18');
  });

  it.each([/November 23, 2026/, /November 25, 2026/, /November 29, 2026/])(
    'only closes for the day %s of the shown week (AC-4)',
    async (name) => {
      const { user } = setup(weekView());
      await user.click(rangeButton());
      await calendar();

      await user.click(day(name));

      expect(push).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    },
  );

  it('opens the current week with This week from another week, the tab kept (AC-4)', async () => {
    const { user } = setup(PAST, 'comparison');
    await user.click(rangeButton());
    await calendar();

    await user.click(screen.getByRole('button', { name: 'This week' }));

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/weekly-focus?week=2026-11-23&tab=comparison');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('only closes with This week on the current week, the focus back on the range button (AC-4)', async () => {
    const { user } = setup(weekView());
    await user.click(rangeButton());
    await calendar();

    await user.click(screen.getByRole('button', { name: 'This week' }));

    expect(push).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(rangeButton()).toHaveFocus());
  });

  it('opens a beyond week on the month of the last plannable Sunday (AC-4)', async () => {
    const beyond = weekView({
      kind: 'future',
      plannable: false,
      weekStart: '2027-01-11',
      weekEnd: '2027-01-17',
      previousWeekStart: '2027-01-04',
      nextWeekStart: '2027-01-18',
    });
    const { user } = setup(beyond);

    await user.click(rangeButton());

    expect(within(await calendar()).getByRole('grid')).toHaveAccessibleName('December 2026');
    await waitFor(() => expect(day(/December 27, 2026/)).toHaveFocus());
  });
});
