import { act, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MouseEvent, ReactNode } from 'react';
import { formatCalendarDate, type Locale } from '@/features/i18n';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import {
  GOAL,
  IN_CURRENT_WEEK,
  Owner,
  OTHER_GOAL_ENTRY,
  OUTSIDE_DATES,
  OUTSIDE_NO_WEEK,
  PAGE,
  setUrl,
  WEEK,
} from '@/test/saved-contribution-harness';
import type { SavedContribution } from '../types';
import { useContributionSavedLine } from './use-contribution-saved-line';
import { useSavedContribution } from './use-saved-contribution';

const nav = vi.hoisted(() => ({ pathname: '/en/contributions', search: '' }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

beforeEach(() => {
  setUrl(nav, PAGE);
  takeFilterFocus('');
});
afterEach(() => {
  window.history.replaceState({}, '', '/');
});

type Week = typeof WEEK | null;

function setup({ locale = 'en', week = WEEK }: { locale?: Locale; week?: Week } = {}) {
  const view = renderHook(
    (props: { week: Week }) => ({
      line: useContributionSavedLine(locale, props.week),
      saved: useSavedContribution(),
    }),
    {
      initialProps: { week },
      wrapper: ({ children }: { children: ReactNode }) => <Owner locale={locale}>{children}</Owner>,
    },
  );
  return {
    result: view.result,
    line: () => view.result.current.line,
    report: (entry: SavedContribution | null) => act(() => view.result.current.saved.report(entry)),
    /** A navigation: the mocked and the real URL change, the hook renders again. */
    go: (pathname: string, search = '') => {
      setUrl(nav, pathname, search);
      view.rerender({ week });
    },
  };
}

const click = (overrides: Record<string, unknown> = {}) =>
  ({
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    currentTarget: document.createElement('a'),
    preventDefault: vi.fn(),
    ...overrides,
  }) as unknown as MouseEvent<HTMLAnchorElement>;

describe('useContributionSavedLine text (AC-1, AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'says the entry is outside the dates shown, with its formatted date, for %s (AC-1, ADR-020)',
    (locale) => {
      const { report, line } = setup({ locale });

      report(OUTSIDE_DATES);

      const date = formatCalendarDate(locale, OUTSIDE_DATES.date);
      expect(line()?.text).toBe(
        locale === 'en'
          ? `Contribution for ${date} saved. It is outside the dates shown.`
          : `Внесок за ${date} збережено. Він поза показаними датами.`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'says the entry is outside the filters shown when its date is inside, for %s (AC-1)',
    (locale) => {
      setUrl(nav, `/${locale}/contributions`, `goalId=${GOAL}`);
      const { report, line } = setup({ locale });

      report(OTHER_GOAL_ENTRY);

      const date = formatCalendarDate(locale, OTHER_GOAL_ENTRY.date);
      expect(line()?.text).toBe(
        locale === 'en'
          ? `Contribution for ${date} saved. It is outside the filters shown.`
          : `Внесок за ${date} збережено. Він поза вибраними фільтрами.`,
      );
    },
  );

  it('reads the dates of the URL, not the current week, when the URL has them (AC-1)', () => {
    setUrl(nav, PAGE, 'from=2026-11-01&to=2026-11-30');
    const { report, line } = setup();

    report(IN_CURRENT_WEEK);

    expect(line()?.text).toMatch(/outside the dates shown/);
  });

  it('shows no line when the entry is inside the list as shown (AC-2)', () => {
    const { report, line } = setup();

    report(IN_CURRENT_WEEK);

    expect(line()).toBeNull();
  });

  it('shows no line before any save (AC-1)', () => {
    expect(setup().line()).toBeNull();
  });

  it('shows no line when the api week could not be read (AC-1)', () => {
    const { report, line } = setup({ week: null });

    report(OUTSIDE_DATES);

    expect(line()).toBeNull();
  });
});

describe('useContributionSavedLine link (AC-3)', () => {
  it('points at the list of the entry week, with no Project or Goal (AC-3)', () => {
    setUrl(nav, PAGE, `goalId=${GOAL}`);
    const { report, line } = setup();

    report(OUTSIDE_DATES);

    expect(line()?.href).toBe('/en/contributions?from=2026-11-30&to=2026-12-06');
  });

  it('points at the bare list when the entry week is the current week, in the locale of the page (AC-3)', () => {
    setUrl(nav, '/uk/contributions', `goalId=${GOAL}`);
    const { report, line } = setup({ locale: 'uk' });

    report(OTHER_GOAL_ENTRY);

    expect(line()?.href).toBe('/uk/contributions');
  });

  it('has no link when the answer had no week, the text stays (AC-3, AC-6)', () => {
    const { report, line } = setup();

    report(OUTSIDE_NO_WEEK);

    expect(line()?.href).toBeNull();
    expect(line()?.text).toMatch(/saved\. It is outside the dates shown\./);
  });

  it('marks the From filter for the focus on a plain click (AC-3, D-04-15)', () => {
    const { report, line } = setup();
    report(OUTSIDE_DATES);
    const href = line()?.href as string;

    act(() => line()?.handleShowWeek(click()));

    expect(takeFilterFocus(href)).toBe('from');
  });

  it.each([
    ['meta', { metaKey: true }],
    ['ctrl', { ctrlKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('marks nothing for a %s click (AC-3)', (_name, overrides) => {
    const { report, line } = setup();
    report(OUTSIDE_DATES);
    const href = line()?.href as string;

    act(() => line()?.handleShowWeek(click(overrides)));

    expect(takeFilterFocus(href)).toBeNull();
  });
});

describe('useContributionSavedLine lifetime (AC-2, AC-5)', () => {
  it('replaces the line on a later outside save (AC-5)', () => {
    const { report, line } = setup();
    report(OUTSIDE_DATES);

    report({ ...OUTSIDE_DATES, date: '2026-11-23' });

    expect(line()?.text).toContain(formatCalendarDate('en', '2026-11-23'));
  });

  it('removes the line on a later inside save (AC-2)', () => {
    const { report, line } = setup();
    report(OUTSIDE_DATES);

    report(IN_CURRENT_WEEK);

    expect(line()).toBeNull();
  });

  it('removes the line and the stamp when the URL search changes, and Back to the stamped search does not bring it back (AC-5)', () => {
    const { report, line, go, result } = setup();
    report(OUTSIDE_DATES);
    expect(line()).not.toBeNull();

    go(PAGE, `goalId=${GOAL}`);
    expect(line()).toBeNull();
    expect(result.current.saved.stamp).toBeNull();

    go(PAGE, '');
    expect(line()).toBeNull();
  });

  it('removes the line when the pathname changes, and coming back does not bring it back (AC-5)', () => {
    const { report, line, go } = setup();
    report(OUTSIDE_DATES);

    go('/uk/contributions');
    expect(line()).toBeNull();

    go(PAGE);
    expect(line()).toBeNull();
  });

  it('keeps the line while the URL stays as it was saved on (AC-5)', () => {
    const search = 'projectId=0f8fad5b-d9cb-469f-a165-70867728950e&from=2026-12-07';
    setUrl(nav, PAGE, search);
    const { report, line, go } = setup();
    report(OUTSIDE_DATES);

    go(PAGE, search);

    expect(line()).not.toBeNull();
  });
});

describe('useContributionSavedLine Close (AC-4)', () => {
  it('removes the line and focuses the control that opened the dialog (AC-4)', async () => {
    const { report, line, result } = setup();
    const opener = screen.getByRole('button', { name: 'Add Contribution' });
    await userEvent.setup({ pointerEventsCheck: 0 }).click(opener);
    report(OUTSIDE_DATES);

    act(() => line()?.handleClose());

    expect(line()).toBeNull();
    expect(result.current.saved.stamp).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('focuses the page title when the opener is gone (AC-4)', async () => {
    const { report, line } = setup();
    const opener = screen.getByRole('button', { name: 'Add Contribution' });
    await userEvent.setup({ pointerEventsCheck: 0 }).click(opener);
    report(OUTSIDE_DATES);
    opener.remove();

    act(() => line()?.handleClose());

    expect(line()).toBeNull();
    expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus();
  });
});
