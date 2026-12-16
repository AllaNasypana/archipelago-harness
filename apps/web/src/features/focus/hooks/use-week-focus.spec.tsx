import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { TestProviders } from '@/test/render-with-i18n';
import { weekView } from '@/test/fixtures/week-view';
import { WeekControl } from '../components/week-control';
import { WeekLoadError } from '../components/week-load-error';
import { WeekTabs } from '../components/week-tabs';
import { WEEK_FOCUS_KINDS } from '../constants';
import type { WeekFocusMark, WeekView, WeeklyFocusTab } from '../types';
import { markWeekFocus, takeWeekFocus } from '../utils/pending-week-focus';

let search = '';
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push, refresh: vi.fn() }),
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

const ALL: readonly WeekFocusMark[] = [...WEEK_FOCUS_KINDS, 'tab'];
const CURRENT = weekView();
const PAST = weekView({
  kind: 'past',
  plannable: false,
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  previousWeekStart: '2026-11-09',
  nextWeekStart: '2026-11-23',
});
const NEXT = weekView({
  kind: 'future',
  weekStart: '2026-11-30',
  weekEnd: '2026-12-06',
  previousWeekStart: '2026-11-23',
  nextWeekStart: '2026-12-07',
});
const BEFORE_LAST = weekView({
  kind: 'future',
  weekStart: '2026-12-14',
  weekEnd: '2026-12-20',
  previousWeekStart: '2026-12-07',
  nextWeekStart: '2026-12-21',
});
const LAST = weekView({
  kind: 'future',
  weekStart: '2026-12-21',
  weekEnd: '2026-12-27',
  previousWeekStart: '2026-12-14',
  nextWeekStart: '2026-12-28',
});

type FrameProps = { view: WeekView | null; tab?: WeeklyFocusTab };
function Frame({ view, tab = 'plan' }: FrameProps) {
  return (
    <TestProviders>
      <h1 id="page-title" tabIndex={-1}>
        Weekly Focus
      </h1>
      <WeekTabs />
      {view ? <WeekControl view={view} tab={tab} /> : <WeekLoadError />}
    </TestProviders>
  );
}

function setup(initial: FrameProps, query: string) {
  search = query;
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const view = render(<Frame {...initial} />);
  // The change: the focus leaves the control (a skeleton replaces it), the URL and the read move.
  const change = (next: FrameProps, nextQuery: string) => {
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    search = nextQuery;
    view.rerender(<Frame {...next} />);
  };
  return { user, change };
}

const link = (name: string) => screen.getByRole('link', { name });
const title = () => screen.getByRole('heading', { level: 1 });
const tab = (name: string) => screen.getByRole('link', { name });
const rangeButton = () => screen.getByRole('button', { name: /^Choose a week:/, hidden: true });

beforeEach(() => {
  push.mockReset();
  takeWeekFocus(ALL);
});
afterEach(() => {
  takeWeekFocus(ALL);
});

describe('focus after a week change (US-06-19-web AC-7, HSA-R1)', () => {
  it('puts the focus on Previous once the previous week renders (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(link('Previous week'));

    change({ view: PAST }, '?week=2026-11-16');

    expect(link('Previous week')).toHaveFocus();
  });

  it('moves the focus to the title when Previous is disabled on the new week (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(link('Previous week'));

    change({ view: weekView({ ...PAST, previousWeekStart: null }) }, '?week=2026-11-16');

    expect(link('Previous week')).toHaveAttribute('aria-disabled', 'true');
    expect(title()).toHaveFocus();
  });

  it('puts the focus on Next once the next week renders (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(link('Next week'));

    change({ view: NEXT }, '?week=2026-11-30');

    expect(link('Next week')).toHaveFocus();
  });

  it('moves the focus to the title when Next is disabled on the new week (AC-7)', async () => {
    const { user, change } = setup({ view: BEFORE_LAST }, '?week=2026-12-14');
    await user.click(link('Next week'));

    change({ view: LAST }, '?week=2026-12-21');

    expect(link('Next week')).toHaveAttribute('aria-disabled', 'true');
    expect(title()).toHaveFocus();
  });

  it('puts the focus on the range button after a day of the calendar (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(rangeButton());
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: /November 18, 2026/ }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    change({ view: PAST }, '?week=2026-11-16');

    expect(rangeButton()).toHaveFocus();
  });

  it('moves the focus to the title after Go to the current week, whose link is gone (AC-7)', async () => {
    const { user, change } = setup({ view: PAST }, '?week=2026-11-16');
    await user.click(link('Go to the current week'));

    change({ view: CURRENT }, '');

    expect(screen.queryByRole('link', { name: 'Go to the current week' })).toBeNull();
    expect(title()).toHaveFocus();
  });

  it('puts the focus on the selected tab after a tab link (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(tab('Comparison'));

    change({ view: CURRENT, tab: 'comparison' }, '?week=2026-11-23&tab=comparison');

    expect(tab('Comparison')).toHaveAttribute('aria-current', 'page');
    expect(tab('Comparison')).toHaveFocus();
  });
});

describe('focus when the new week is the Load error (US-06-19-web AC-7, Q3)', () => {
  it('moves the focus to the title after Next (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(link('Next week'));

    change({ view: null }, '?week=2026-11-30');

    expect(screen.queryByRole('group', { name: 'Week' })).toBeNull();
    expect(title()).toHaveFocus();
  });

  it('keeps the focus on the selected tab after a tab link (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(tab('History'));

    change({ view: null }, '?week=2026-11-23&tab=history');

    expect(tab('History')).toHaveFocus();
  });

  it('keeps the focus on the selected tab when a tab link is used on the Load error (AC-7)', async () => {
    const { user, change } = setup({ view: null }, '?week=2026-11-23');
    await user.click(tab('Comparison'));

    change({ view: null }, '?week=2026-11-23&tab=comparison');

    expect(tab('Comparison')).toHaveAttribute('aria-current', 'page');
    expect(tab('Comparison')).toHaveFocus();
  });

  it('moves the focus to the title after the range button lands on the Load error (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(rangeButton());
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: /November 18, 2026/ }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    change({ view: null }, '?week=2026-11-16');

    expect(title()).toHaveFocus();
  });
});

describe('focus marks (US-06-19-web AC-7)', () => {
  it('leaves a week mark to the week control: the tabs do not take it (AC-7)', () => {
    markWeekFocus('next');
    search = '?week=2026-11-23';
    const view = render(
      <TestProviders>
        <WeekTabs />
      </TestProviders>,
    );

    search = '?week=2026-11-23&tab=history';
    view.rerender(
      <TestProviders>
        <WeekTabs />
      </TestProviders>,
    );

    expect(document.body).toHaveFocus();
    expect(takeWeekFocus(['next'])).toBe('next');
  });

  it('takes the mark on a mount, not only on a change (AC-7)', () => {
    markWeekFocus('previous');

    setup({ view: CURRENT }, '?week=2026-11-23');

    expect(link('Previous week')).toHaveFocus();
    expect(takeWeekFocus(ALL)).toBeNull();
  });

  it('moves no focus when there is no mark, as on a first load or Back (AC-7)', () => {
    const { change } = setup({ view: CURRENT }, '?week=2026-11-23');
    expect(document.body).toHaveFocus();

    change({ view: PAST }, '?week=2026-11-16');

    expect(document.body).toHaveFocus();
  });

  it('moves no focus after a modified click (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');

    await user.keyboard('{Control>}');
    await user.click(link('Next week'));
    await user.keyboard('{/Control}');
    change({ view: NEXT }, '?week=2026-11-30');

    expect(document.body).toHaveFocus();
    expect(takeWeekFocus(ALL)).toBeNull();
  });

  it('moves no focus after a click on the selected tab (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(tab('Plan'));

    change({ view: PAST }, '?week=2026-11-16');

    expect(document.body).toHaveFocus();
  });

  it('marks nothing for a day of the shown week (AC-7)', async () => {
    const { user, change } = setup({ view: CURRENT }, '?week=2026-11-23');
    await user.click(rangeButton());
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: /November 25, 2026/ }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    act(() => (document.activeElement as HTMLElement | null)?.blur());

    change({ view: PAST }, '?week=2026-11-16');

    expect(document.body).toHaveFocus();
  });
});
