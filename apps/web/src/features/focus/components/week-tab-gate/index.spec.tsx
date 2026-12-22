import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { TestProviders } from '@/test/render-with-i18n';
import {
  attentionGoal,
  attentionPlannedGoal,
  versionAttention,
  weekAttention,
} from '@/test/fixtures/week-attention';
import { weekView } from '@/test/fixtures/week-view';
import {
  planGoal,
  planHistory,
  planHistoryItem,
  planVersion,
  REVIEW_TEXT,
  weeklyPlan,
} from '@/test/fixtures/weekly-plan';
import type { CarriedPlan } from '../../types';
import { requireCarryForward } from '../../utils/require-carry-forward';
import { requireEligibleGoals } from '../../utils/require-eligible-goals';
import { requirePlanHistory } from '../../utils/require-plan-history';
import { requireWeekAttention } from '../../utils/require-week-attention';
import { requireWeekView } from '../../utils/require-week-view';
import { requireWeeklyPlan } from '../../utils/require-weekly-plan';
import { WeekTabGate } from './index';

vi.mock('../../utils/require-carry-forward', () => ({ requireCarryForward: vi.fn() }));
vi.mock('../../utils/require-eligible-goals', () => ({ requireEligibleGoals: vi.fn() }));
vi.mock('../../utils/require-plan-history', () => ({ requirePlanHistory: vi.fn() }));
vi.mock('../../utils/require-week-attention', () => ({ requireWeekAttention: vi.fn() }));
vi.mock('../../utils/require-week-view', () => ({ requireWeekView: vi.fn() }));
vi.mock('../../utils/require-weekly-plan', () => ({ requireWeeklyPlan: vi.fn() }));
vi.mock('../week-load-error', () => ({ WeekLoadError: () => <p>load-error</p> }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const read = vi.mocked(requireWeekView);
const readPlan = vi.mocked(requireWeeklyPlan);
const readEligible = vi.mocked(requireEligibleGoals);
const readHistory = vi.mocked(requirePlanHistory);
const readCarry = vi.mocked(requireCarryForward);
const readAttention = vi.mocked(requireWeekAttention);
const ELIGIBLE = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
];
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
  return render(
    <TestProviders locale={locale}>
      <QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>
    </TestProviders>,
  );
}

beforeEach(() => {
  read.mockReset().mockResolvedValue(weekView());
  readPlan.mockReset().mockResolvedValue({ timeZone: 'UTC', plan: null });
  readEligible.mockReset().mockResolvedValue(ELIGIBLE);
  readHistory.mockReset().mockResolvedValue(planHistory());
  readCarry.mockReset().mockResolvedValue({ carried: null });
  readAttention
    .mockReset()
    .mockResolvedValue(weekAttention({ trackedMinutes: 0, original: null, current: null }));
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

const PAST = {
  kind: 'past',
  plannable: false,
  weekStart: '2026-11-09',
  weekEnd: '2026-11-15',
} as const;
const FUTURE = { kind: 'future', weekStart: '2026-11-30', weekEnd: '2026-12-06' } as const;
const stateOf = (patch: object) => ({ plan: planVersion(patch) });

describe('WeekTabGate on Plan with a confirmed plan (US-06-03-web AC-1, AC-2, AC-5, AC-6)', () => {
  beforeEach(() => {
    readPlan.mockResolvedValue(weeklyPlan());
  });

  it.each([
    ['en', 'Weekly Plan', 'Original · Current v1', 'Edit Plan'],
    ['uk', 'Тижневий план', 'Початковий · Поточний v1', 'Редагувати план'],
  ] as const)(
    'shows the version badge beside the h2, the table and Edit Plan in %s (AC-1, AC-5)',
    async (locale, heading, badge, edit) => {
      const { container } = await show(locale, {});

      const h2 = screen.getByRole('heading', { level: 2, name: heading });
      expect(container.querySelectorAll('h2')).toHaveLength(1);
      expect(h2).not.toContainElement(screen.getByText(badge));
      expect(screen.getByRole('table', { name: heading })).toBeVisible();
      expect(screen.getByRole('link', { name: 'Read books' })).toHaveAttribute(
        'href',
        `/${locale}/goals/goal-1`,
      );
      const button = screen.getByRole('button', { name: edit });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toBeEnabled();
      expect(screen.queryByText('load-error')).toBeNull();
    },
  );

  it('reads the plan of the locale and the week of the view, not the URL text (AC-6)', async () => {
    read.mockResolvedValue(weekView({ weekStart: '2026-11-30', weekEnd: '2026-12-06' }));

    await show('uk', { week: '2026-11-30' });

    expect(readPlan).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-30');
  });

  it('reads the plan of a week the page URL does not name from the view (AC-6)', async () => {
    await show('en', {});

    expect(readPlan).toHaveBeenCalledExactlyOnceWith('en', '2026-11-23');
  });

  it('shows Edit Plan on a plannable future week (AC-5)', async () => {
    read.mockResolvedValue(weekView(FUTURE));

    await show('en', { week: '2026-11-30' });

    expect(screen.getByRole('button', { name: 'Edit Plan' })).toBeEnabled();
  });

  it.each([
    ['a past week', PAST],
    ['a finalized week', { finalized: true }],
    ['a finalized past week', { ...PAST, finalized: true }],
  ] as const)('shows the plan of %s without Edit Plan (AC-5)', async (_name, patch) => {
    read.mockResolvedValue(weekView(patch));

    await show('en', {});

    expect(screen.getByRole('table', { name: 'Weekly Plan' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Edit Plan' })).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the Needs Review badge and Not allocated when needsReview is true (AC-2)', async () => {
    readPlan.mockResolvedValue(
      weeklyPlan({
        ...stateOf({
          goals: [planGoal()],
          totalPlannedAttention: 60,
          unallocated: 40,
          needsReview: true,
        }),
      }),
    );

    await show('en', {});

    expect(screen.getByText('Needs Review')).toBeVisible();
    expect(screen.getByText('Not allocated: 40%')).toBeVisible();
  });

  it('shows Needs Review, the inactive line and no "Not allocated" for inactive Goals at 100% (US-06-20-web AC-1)', async () => {
    readPlan.mockResolvedValue(
      weeklyPlan(
        stateOf({
          goals: [planGoal({ archived: true, causesNeedsReview: true })],
          totalPlannedAttention: 100,
          unallocated: 0,
          needsReview: true,
          needsReviewReasons: ['inactive_goals'],
        }),
      ),
    );

    await show('en', {});

    expect(screen.getByText('Needs Review')).toBeVisible();
    expect(screen.getByText(REVIEW_TEXT.en.inactive)).toBeVisible();
    expect(screen.queryByText(/Not allocated/)).toBeNull();
  });

  it('shows neither Needs Review nor Not allocated when needsReview is false (AC-2)', async () => {
    readPlan.mockResolvedValue(weeklyPlan(stateOf({ unallocated: 40, needsReview: true })));
    const { unmount } = await show('en', {});
    expect(screen.getByText('Needs Review')).toBeVisible();
    unmount();

    readPlan.mockResolvedValue(weeklyPlan(stateOf({ unallocated: 0, needsReview: false })));
    await show('en', {});

    expect(screen.queryByText('Needs Review')).toBeNull();
    expect(screen.queryByText(/Not allocated/)).toBeNull();
  });

  it('shows Current v2 without Original for a second version (AC-1)', async () => {
    readPlan.mockResolvedValue(weeklyPlan(stateOf({ version: 2 })));

    await show('en', {});

    expect(screen.getByText('Current v2')).toBeVisible();
    expect(screen.queryByText(/Original · Current/)).toBeNull();
  });

  it('shows the state badge and no warning line for a Goal the api does not mark (US-06-20-web AC-3, AC-4)', async () => {
    readPlan.mockResolvedValue(weeklyPlan(stateOf({ goals: [planGoal({ completed: true })] })));

    await show('en', {});

    expect(screen.getByText('Completed')).toBeVisible();
    expect(screen.queryByText(/no longer active/)).toBeNull();
    expect(screen.queryByText(REVIEW_TEXT.en.row)).toBeNull();
  });
});

describe('WeekTabGate on Plan without a plan (US-06-03-web AC-4)', () => {
  it.each([
    ['en', 'No weekly plan yet', 'Create Weekly Plan'],
    ['uk', 'Тижневого плану ще немає', 'Створити тижневий план'],
  ] as const)(
    'shows the Empty state with Create on a plannable week in %s (AC-4)',
    async (locale, title, create) => {
      const { container } = await show(locale, {});

      expect(screen.getByText(title)).toBeVisible();
      const button = screen.getByRole('button', { name: create });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toBeEnabled();
      expect(container.querySelectorAll('h2')).toHaveLength(1);
      expect(screen.queryByRole('button', { name: /Edit Plan|Редагувати/ })).toBeNull();
      expect(screen.queryByText('load-error')).toBeNull();
      expect(readEligible).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('shows the Empty state on a plannable future week (AC-4)', async () => {
    read.mockResolvedValue(weekView(FUTURE));

    await show('en', { week: '2026-11-30' });

    expect(screen.getByRole('button', { name: 'Create Weekly Plan' })).toBeEnabled();
    expect(readEligible).toHaveBeenCalledExactlyOnceWith('en');
  });

  it.each([
    ['a past week', PAST],
    ['a finalized week', { finalized: true }],
  ] as const)('shows "No confirmed plan" without an action on %s (AC-4)', async (_name, patch) => {
    read.mockResolvedValue(weekView(patch));

    await show('en', {});

    expect(screen.getByText('No confirmed plan')).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('No weekly plan yet')).toBeNull();
    expect(readEligible).not.toHaveBeenCalled();
  });

  it('shows "No confirmed plan" in uk on a past week (AC-4)', async () => {
    read.mockResolvedValue(weekView(PAST));

    await show('uk', {});

    expect(screen.getByText('Немає підтвердженого плану')).toBeVisible();
  });
});

describe('WeekTabGate reads the eligible Goals (US-06-02-web AC-7)', () => {
  it('reads them once with the locale and hands them to the create block, whose heading is the only h2 (AC-7)', async () => {
    const { container } = await show('uk', {});

    expect(readEligible).toHaveBeenCalledExactlyOnceWith('uk');
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: 'Тижневий план' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Створити тижневий план' })).toBeEnabled();
    expect(screen.queryByText('load-error')).toBeNull();
  });

  it('shows the heading and the Load error and no Create button when the read failed (AC-7)', async () => {
    readEligible.mockResolvedValue(null);

    const { container } = await show('en', {});

    const card = container.querySelector('.card.section-card') as HTMLElement;
    expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).toBeVisible();
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(within(card).getByText('load-error')).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('No weekly plan yet')).toBeNull();
  });

  it('lets the redirect of the eligible read propagate (AC-7)', async () => {
    readEligible.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(show('en', {})).rejects.toThrow('NEXT_REDIRECT');
  });

  it.each([
    ['a past week with a plan', PAST, { timeZone: 'UTC', plan: weeklyPlan().plan }],
    [
      'a finalized week with a plan',
      { finalized: true },
      { timeZone: 'UTC', plan: weeklyPlan().plan },
    ],
    ['a past week', PAST, { timeZone: 'UTC', plan: null }],
    ['a finalized week', { finalized: true }, { timeZone: 'UTC', plan: null }],
    ['a week whose plan could not be read', {}, null],
  ] as const)('reads no eligible Goal for %s (AC-7)', async (_name, patch, planRead) => {
    read.mockResolvedValue(weekView(patch));
    readPlan.mockResolvedValue(planRead);

    await show('en', {});

    expect(readEligible).not.toHaveBeenCalled();
  });

  it('reads none on a beyond week, when the week view failed, or on the other tabs (AC-7)', async () => {
    read.mockResolvedValue(weekView(BEYOND));
    await show('en', { week: '2027-01-11' });
    expect(readEligible).not.toHaveBeenCalled();
    cleanup();

    read.mockResolvedValue(null);
    await show('en', {});
    expect(readEligible).not.toHaveBeenCalled();
    cleanup();

    read.mockResolvedValue(weekView());
    for (const tab of ['comparison', 'history'] as const) {
      await show('en', { tab });
      cleanup();
    }
    expect(readEligible).not.toHaveBeenCalled();
  });
});

describe('WeekTabGate when the plan cannot be read (US-06-03-web AC-6)', () => {
  it('keeps the h2 and shows the Load error without badges or buttons (AC-6)', async () => {
    readPlan.mockResolvedValue(null);

    const { container } = await show('en', {});

    const card = container.querySelector('.card.section-card') as HTMLElement;
    expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).toBeVisible();
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(within(card).getByText('load-error')).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/Current v|Needs Review/)).toBeNull();
    expect(screen.queryByText('No weekly plan yet')).toBeNull();
    expect(screen.queryByText('No confirmed plan')).toBeNull();
  });

  it('reads no plan when the week view failed (AC-6)', async () => {
    await show('en', {});
    expect(readPlan).toHaveBeenCalledOnce();
    cleanup();

    read.mockResolvedValue(null);
    await show('en', {});

    expect(readPlan).toHaveBeenCalledOnce();
    expect(screen.getByText('load-error')).toBeVisible();
  });

  it('lets the redirect of the plan read propagate (AC-6)', async () => {
    readPlan.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(show('en', {})).rejects.toThrow('NEXT_REDIRECT');
  });

  it('reads no plan on a beyond week (AC-6)', async () => {
    await show('en', {});
    expect(readPlan).toHaveBeenCalledOnce();
    cleanup();

    read.mockResolvedValue(weekView(BEYOND));
    await show('en', { week: '2027-01-11' });

    expect(readPlan).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(['comparison', 'history'] as const)('reads no plan on the %s tab (AC-6)', async (tab) => {
    readPlan.mockResolvedValue(weeklyPlan());
    await show('en', {});
    expect(readPlan).toHaveBeenCalledOnce();
    cleanup();

    readHistory.mockResolvedValue(planHistory({ items: [] }));
    await show('en', { tab });

    expect(readPlan).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/Current v|Needs Review/)).toBeNull();
  });
});

describe('WeekTabGate reads the eligible Goals for the edit of a plan (US-06-07-web AC-1, AC-7)', () => {
  beforeEach(() => {
    readPlan.mockResolvedValue(weeklyPlan());
  });

  it.each([
    ['en', 'Weekly Plan', 'Edit Plan'],
    ['uk', 'Тижневий план', 'Редагувати план'],
  ] as const)(
    'reads them once with the locale and renders the edit block with the badges, the view and Edit Plan in %s (AC-7)',
    async (locale, heading, edit) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { container } = await show(locale, {});

      expect(readEligible).toHaveBeenCalledExactlyOnceWith(locale);
      expect(container.querySelectorAll('h2')).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeVisible();
      expect(screen.getByRole('table', { name: heading })).toBeVisible();
      expect(screen.getByRole('button', { name: edit })).toBeEnabled();
      expect(screen.queryByText('load-error')).toBeNull();
      await user.click(screen.getByRole('button', { name: edit }));
      // One table keeps the heading's name, the form's: the read view's table is gone.
      const table = screen.getByRole('table', { name: heading });
      expect(within(table).getByRole('textbox', { name: /Read books/ })).toHaveValue('60');
      expect(screen.queryByRole('button', { name: edit })).toBe(null);
    },
  );

  it('reads them on a plannable future week with a plan (AC-7)', async () => {
    read.mockResolvedValue(weekView(FUTURE));

    await show('en', { week: '2026-11-30' });

    expect(readEligible).toHaveBeenCalledExactlyOnceWith('en');
    expect(screen.getByRole('button', { name: 'Edit Plan' })).toBeEnabled();
  });

  it('shows the heading and the Load error, with no badges, view or Edit Plan, when that read failed (AC-7)', async () => {
    readEligible.mockResolvedValue(null);

    const { container } = await show('en', {});

    const card = container.querySelector('.card.section-card') as HTMLElement;
    expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).toBeVisible();
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(within(card).getByText('load-error')).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/Current v|Original|Needs Review/)).toBeNull();
  });

  it('lets the redirect of that read propagate (AC-7)', async () => {
    readEligible.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(show('en', {})).rejects.toThrow('NEXT_REDIRECT');
  });
});

describe('WeekTabGate edit block across weeks and re-reads (US-06-07-web AC-1, AC-6, AC-7)', () => {
  const MORE = [
    ...ELIGIBLE,
    { goalId: 'goal-3', name: 'Run a marathon', projectId: 'project-1', projectName: 'Health' },
  ];
  const fetchMock = vi.fn<typeof fetch>();
  const bff = (status: number, body?: unknown) =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
  const field = (goal: string) =>
    screen.getByRole('textbox', { name: `Planned Attention: ${goal}` });
  const addGoal = () => screen.getByRole('combobox', { name: /^Add a goal/, hidden: true });
  const pageTitle = () => screen.getByRole('heading', { level: 1, name: 'Page title' });

  /** The gate renders again with the next read, as Next does after a re-read or a week change. */
  async function mount(query: Record<string, string | string[] | undefined> = {}) {
    const client = new QueryClient();
    const wrap = (element: ReactNode) => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
            Page title
          </h1>
          {element}
        </QueryClientProvider>
      </TestProviders>
    );
    const view = render(wrap(await WeekTabGate(props('en', query))));
    return {
      ...view,
      update: async (next: Record<string, string | string[] | undefined> = {}) =>
        view.rerender(wrap(await WeekTabGate(props('en', next)))),
    };
  }

  beforeEach(() => {
    readPlan.mockResolvedValue(weeklyPlan());
    readEligible.mockResolvedValue(MORE);
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('drops an open Edit form and its draft when the week changes and shows the new week card (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const gate = await mount();
    await user.click(screen.getByRole('button', { name: 'Edit Plan' }));
    await user.type(field('Read books'), '5');
    expect(screen.getByRole('textbox', { name: /Read books/ })).toBeVisible();

    read.mockResolvedValue(weekView(FUTURE));
    await gate.update({ week: '2026-11-30' });

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'Edit Plan' })).toBeEnabled();
    expect(screen.getByRole('table', { name: 'Weekly Plan' })).toBeVisible();
  });

  it('drops an open Create form and its draft when the week changes likewise (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    readPlan.mockResolvedValue({ timeZone: 'UTC', plan: null });
    const gate = await mount();
    await user.click(screen.getByRole('button', { name: 'Create Weekly Plan' }));
    expect(addGoal()).toBeVisible();

    read.mockResolvedValue(weekView(FUTURE));
    await gate.update({ week: '2026-11-30' });

    expect(screen.queryByRole('combobox', { name: /^Add a goal/, hidden: true })).toBeNull();
    expect(screen.getByRole('button', { name: 'Create Weekly Plan' })).toBeEnabled();
  });

  it('keeps an open form and its draft when a re-read brings no eligible Goals (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const gate = await mount();
    await user.click(screen.getByRole('button', { name: 'Edit Plan' }));
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');

    readEligible.mockResolvedValue(null);
    await gate.update();

    expect(field('Read books')).toHaveValue('50');
    expect(addGoal()).toBeEnabled();
    expect(screen.queryByText('load-error')).toBeNull();
  });

  it('shows one Load error and no badges, view or Edit Plan for a closed block when the read failed (AC-7)', async () => {
    readEligible.mockResolvedValue(null);

    await mount();

    expect(screen.getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Edit Plan' })).toBeNull();
    expect(screen.queryByText(/Current v|Original/)).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('after refused Goals and a failed re-read, Cancel puts the focus on the page title with one Load error (AC-1, AC-6, AC-7)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.2.goalId': ['goal_archived'] } }),
    );
    const gate = await mount();
    await user.click(screen.getByRole('button', { name: 'Edit Plan' }));
    await user.click(addGoal());
    await user.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: 'Run a marathon — Health',
      }),
    );
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');
    await user.type(field('Run a marathon'), '10');
    await user.click(screen.getByRole('button', { name: /^Save Changes/ }));
    expect(
      await screen.findByText('No longer active. Remove it or replace it to save the plan.'),
    ).toBeVisible();
    readEligible.mockResolvedValue(null);
    await gate.update();
    expect(field('Read books')).toHaveValue('50');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Edit Plan' })).toBeNull();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });
});

const CARRIED: CarriedPlan = {
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 60 }),
  ],
};
const planned = (goal: string) =>
  screen.getByRole('textbox', { name: `Planned Attention: ${goal}` });

describe('WeekTabGate reads the carry forward of a Create week (US-06-09-web AC-1, AC-6, AC-7)', () => {
  it('reads it once with the locale and the week, and opens the carried draft in the card (AC-1)', async () => {
    readCarry.mockResolvedValue({ carried: CARRIED });

    const { container } = await show('en', {});

    expect(readCarry).toHaveBeenCalledExactlyOnceWith('en', '2026-11-23');
    expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: /^Carried forward from/ })).toBeVisible();
    expect(container.querySelectorAll('h2')).toHaveLength(2);
    expect(screen.getByText('Draft · not saved')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Start from Empty Plan' })).toBeEnabled();
    expect(planned('Ship the app')).toHaveValue('40');
    expect(planned('Read books')).toHaveValue('60');
    expect(screen.queryByText('No weekly plan yet')).toBeNull();
    expect(screen.queryByText('load-error')).toBeNull();
  });

  it('shows the carried draft in Ukrainian (AC-1)', async () => {
    readCarry.mockResolvedValue({ carried: CARRIED });

    await show('uk', {});

    expect(readCarry).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-23');
    expect(screen.getByRole('button', { name: 'Почати з порожнього плану' })).toBeVisible();
    expect(screen.getByText('Чернетка · не збережено')).toBeVisible();
  });

  it('shows the Empty state with Create only and no banner when nothing is carried (AC-6)', async () => {
    const { container } = await show('en', {});

    expect(screen.getByRole('button', { name: 'Create Weekly Plan' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Carry Forward Last Plan' })).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(container.querySelectorAll('h2')).toHaveLength(1);
  });

  it.each([
    ['a plan read that failed', {}, null],
    ['a past week', PAST, { timeZone: 'UTC', plan: null }],
    ['a finalized week', { finalized: true }, { timeZone: 'UTC', plan: null }],
    ['a week with a confirmed plan (Edit)', {}, weeklyPlan()],
    ['a past week with a plan', PAST, weeklyPlan()],
  ] as const)('reads no carry for %s (AC-1)', async (_name, patch, planRead) => {
    read.mockResolvedValue(weekView(patch));
    readPlan.mockResolvedValue(planRead);

    await show('en', {});

    expect(readCarry).not.toHaveBeenCalled();
  });

  it('reads none on a beyond week, when the week view failed, or on the other tabs (AC-1)', async () => {
    read.mockResolvedValue(weekView(BEYOND));
    await show('en', { week: '2027-01-11' });
    expect(readCarry).not.toHaveBeenCalled();
    cleanup();

    read.mockResolvedValue(null);
    await show('en', {});
    expect(readCarry).not.toHaveBeenCalled();
    cleanup();

    read.mockResolvedValue(weekView());
    for (const tab of ['comparison', 'history'] as const) {
      await show('en', { tab });
      cleanup();
    }
    expect(readCarry).not.toHaveBeenCalled();
  });

  it('shows the heading and one Load error, no Empty state, no button, no form when the carry read failed (AC-7)', async () => {
    readCarry.mockResolvedValue(null);

    const { container } = await show('en', {});

    const card = container.querySelector('.card.section-card') as HTMLElement;
    expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).toBeVisible();
    expect(within(card).getAllByText('load-error')).toHaveLength(1);
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText('No weekly plan yet')).toBeNull();
  });

  it('shows one Load error when both the eligible and the carry read failed (AC-7)', async () => {
    readEligible.mockResolvedValue(null);
    readCarry.mockResolvedValue(null);

    await show('en', {});

    expect(screen.getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('lets the redirect of the carry read propagate (AC-7)', async () => {
    readCarry.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(show('en', {})).rejects.toThrow('NEXT_REDIRECT');
  });
});

const V2 = planHistoryItem({
  number: 2,
  confirmedAt: '2026-11-26T10:30:00Z',
  original: false,
  current: true,
  goals: [planGoal({ goalId: 'g-z', name: 'Zebra', plannedAttention: 100 })],
});
const V1 = planHistoryItem({ goals: [planGoal({ goalId: 'g-a', name: 'Apple' })] });
const PAST_FINALIZED = { kind: 'past', finalized: true, plannable: false } as const;

describe('WeekTabGate on History with versions (US-06-10-web AC-1, AC-2)', () => {
  it('reads the versions of the locale and the week of the view, only on History (AC-1)', async () => {
    read.mockResolvedValue(weekView({ weekStart: '2026-11-30', weekEnd: '2026-12-06' }));

    await show('uk', { week: '2026-11-30', tab: 'history' });

    expect(readHistory).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-30');
  });

  it.each(['plan', 'comparison'] as const)(
    'reads no versions on the %s tab (AC-1)',
    async (tab) => {
      await show('en', { tab });

      expect(readHistory).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['en', 'Version History', [V2, V1], 'Version 2', 'Version 1'],
    ['uk', 'Історія версій', [V2, V1], 'Версія 2', 'Версія 1'],
  ] as const)(
    'shows the table named by the one h2 with the versions newest first in %s (AC-1)',
    async (locale, heading, items, first, second) => {
      readHistory.mockResolvedValue(planHistory({ items: [...items] }));

      const { container } = await show(locale, { tab: 'history' });

      expect(container.querySelectorAll('h2')).toHaveLength(1);
      const table = screen.getByRole('table', { name: heading });
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(3);
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent(first);
      expect(within(rows[2]).getByRole('rowheader')).toHaveTextContent(second);
      expect(screen.queryByRole('button', { name: /Load More|Завантажити/ })).toBeNull();
      expect(screen.queryByText('load-error')).toBeNull();
    },
  );

  it.each([
    ['en', 1, '1 version'],
    ['en', 2, '2 versions'],
    ['uk', 1, '1 версія'],
    ['uk', 2, '2 версії'],
    ['uk', 5, '5 версій'],
  ] as const)(
    'shows the count of versions beside the h2 in %s for %i (AC-1)',
    async (locale, n, text) => {
      readHistory.mockResolvedValue(
        planHistory({
          items: Array.from({ length: n }, (_, index) => planHistoryItem({ number: n - index })),
        }),
      );

      await show(locale, { tab: 'history' });

      const count = screen.getByText(text);
      expect(count).toBeVisible();
      expect(screen.getByRole('heading', { level: 2 })).not.toContainElement(count);
    },
  );

  it('passes the zone of the read to the times (AC-1)', async () => {
    readHistory.mockResolvedValue(planHistory({ timeZone: 'Pacific/Kiritimati', items: [V2] }));

    const { container } = await show('en', { tab: 'history' });

    expect(container.querySelector('time')?.textContent).toContain('Nov 27, 2026');
  });

  it('opens the server-rendered snapshot of a version, named by its heading (AC-2)', async () => {
    const user = userEvent.setup();
    readHistory.mockResolvedValue(planHistory({ items: [V2, V1] }));
    await show('en', { tab: 'history' });

    await user.click(screen.getByRole('button', { name: 'View version 1' }));

    const snapshot = screen.getByRole('table', { name: 'Version 1 — read-only snapshot' });
    expect(within(snapshot).getByRole('link', { name: 'Apple' })).toHaveAttribute(
      'href',
      '/en/goals/g-a',
    );
    expect(screen.queryByRole('link', { name: 'Zebra' })).toBeNull();
  });

  it('closes an open snapshot when the week changes (AC-2, AC-3)', async () => {
    const user = userEvent.setup();
    readHistory.mockResolvedValue(planHistory({ items: [V2, V1] }));
    const client = new QueryClient();
    const wrap = (element: ReactNode) => (
      <TestProviders>
        <QueryClientProvider client={client}>{element}</QueryClientProvider>
      </TestProviders>
    );
    const view = render(wrap(await WeekTabGate(props('en', { tab: 'history' }))));
    await user.click(screen.getByRole('button', { name: 'View version 1' }));
    expect(screen.getByRole('heading', { level: 3 })).toBeVisible();

    read.mockResolvedValue(weekView(FUTURE));
    view.rerender(wrap(await WeekTabGate(props('en', { tab: 'history', week: '2026-11-30' }))));

    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(screen.getByRole('button', { name: 'View version 1' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});

describe('WeekTabGate on History without a confirmed plan (US-06-10-web AC-4, AC-5)', () => {
  beforeEach(() => {
    readHistory.mockResolvedValue(planHistory({ items: [] }));
  });

  it.each([
    ['en', 'the current week', {}, '2026-11-23', 'Go to Plan', '/en/weekly-focus?week=2026-11-23'],
    [
      'uk',
      'a plannable future week',
      FUTURE,
      '2026-11-30',
      'Перейти до плану',
      '/uk/weekly-focus?week=2026-11-30',
    ],
    [
      'en',
      'a week beyond the range',
      BEYOND,
      '2027-01-11',
      'Go to Plan',
      '/en/weekly-focus?week=2027-01-11',
    ],
  ] as const)(
    'shows the no-plan text with a link to the Plan tab of the week for %s, %s (AC-4)',
    async (locale, _name, patch, week, link, href) => {
      read.mockResolvedValue(weekView(patch));

      const { container } = await show(locale, { week, tab: 'history' });

      expect(
        screen.getByText(locale === 'en' ? 'No confirmed plan' : 'Немає підтвердженого плану'),
      ).toBeVisible();
      expect(
        screen.getByText(
          locale === 'en'
            ? 'Versions appear here after you confirm a weekly plan.'
            : 'Версії зʼявляться тут після підтвердження тижневого плану.',
        ),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href);
      expect(screen.queryByRole('table')).toBeNull();
      expect(container.querySelectorAll('h2')).toHaveLength(1);
      expect(screen.queryByText(/^\d+ (versions?|версі[яїй])$/)).toBeNull();
      expect(screen.queryByText('This week is not open for planning yet')).toBeNull();
      expect(screen.queryByText('load-error')).toBeNull();
    },
  );

  it.each([
    [
      'en',
      'a past week',
      PAST,
      'No weekly plan was confirmed for this week, so there is nothing to show here.',
    ],
    [
      'en',
      'a finalized week',
      PAST_FINALIZED,
      'No weekly plan was confirmed for this week, so there is nothing to show here.',
    ],
    [
      'uk',
      'a past week',
      PAST,
      'Для цього тижня тижневий план не підтверджено, тож показати тут нічого.',
    ],
    [
      'uk',
      'a finalized week',
      PAST_FINALIZED,
      'Для цього тижня тижневий план не підтверджено, тож показати тут нічого.',
    ],
  ] as const)(
    'shows the past text and no link in %s for %s (AC-5)',
    async (locale, _name, patch, text) => {
      read.mockResolvedValue(weekView(patch));

      await show(locale, { week: '2026-11-09', tab: 'history' });

      expect(screen.getByText(text)).toBeVisible();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByText('load-error')).toBeNull();
    },
  );
});

describe('WeekTabGate on History when the read failed (US-06-10-web AC-6)', () => {
  it('keeps the heading and shows the Load error when the versions could not be read (AC-6)', async () => {
    readHistory.mockResolvedValue(null);

    const { container } = await show('en', { tab: 'history' });

    const card = container.querySelector('.card.section-card') as HTMLElement;
    expect(screen.getByRole('heading', { level: 2, name: 'Version History' })).toBeVisible();
    expect(within(card).getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Go to Plan' })).toBeNull();
  });

  it('reads no versions and shows the Load error when the week view failed (AC-6)', async () => {
    read.mockResolvedValue(null);

    await show('en', { tab: 'history' });

    expect(readHistory).not.toHaveBeenCalled();
    expect(screen.getAllByText('load-error')).toHaveLength(1);
  });

  it('lets the redirect of the versions read propagate (AC-6)', async () => {
    readHistory.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(show('en', { tab: 'history' })).rejects.toThrow('NEXT_REDIRECT');
  });
});

const OUTSIDE = attentionGoal({ goalId: 'goal-9', name: 'Walk the dog', minutes: 20, actual: 20 });
const ATT_V2 = versionAttention({
  version: 2,
  unplannedMinutes: 20,
  unplanned: 20,
  goals: [attentionPlannedGoal({ goalId: 'g-z', name: 'Zebra', minutes: 80, actual: 80 })],
  unplannedGoals: [OUTSIDE],
});
const ATT_V1 = versionAttention({
  version: 1,
  unplannedMinutes: 0,
  unplanned: 0,
  goals: [attentionPlannedGoal({ goalId: 'g-a', name: 'Apple', minutes: 100, actual: 100 })],
  unplannedGoals: [],
});
const TWO_VERSIONS = weekAttention({ original: ATT_V1, current: ATT_V2 });
const NO_PLAN = weekAttention({ original: null, current: null });
const LINK_TEXT = 'Confirm a weekly plan to compare it with the time you record.';
const PAST_TEXT = 'No weekly plan was confirmed for this week, so there is nothing to show here.';

describe('WeekTabGate reads the attention only on Comparison (US-06-11-web AC-1, AC-6)', () => {
  it('reads it once with the locale and the week of the view on Comparison (AC-1)', async () => {
    read.mockResolvedValue(weekView({ weekStart: '2026-11-30', weekEnd: '2026-12-06' }));

    await show('uk', { week: '2026-11-30', tab: 'comparison' });

    expect(readAttention).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-30');
  });

  it('reads it on a week beyond the range too (AC-1)', async () => {
    read.mockResolvedValue(weekView(BEYOND));

    await show('en', { week: '2027-01-11', tab: 'comparison' });

    expect(readAttention).toHaveBeenCalledExactlyOnceWith('en', '2027-01-11');
  });

  it.each(['plan', 'history'] as const)('reads none on the %s tab (AC-1)', async (tab) => {
    await show('en', { tab });

    expect(readAttention).not.toHaveBeenCalled();
  });

  it('reads none and shows the Load error when the week view failed (AC-6)', async () => {
    read.mockResolvedValue(null);

    await show('en', { tab: 'comparison' });

    expect(readAttention).not.toHaveBeenCalled();
    expect(screen.getAllByText('load-error')).toHaveLength(1);
  });

  it('lets the redirect of the attention read propagate (AC-6)', async () => {
    readAttention.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(show('en', { tab: 'comparison' })).rejects.toThrow('NEXT_REDIRECT');
  });
});

describe('WeekTabGate on Comparison with a plan and time (US-06-11-web AC-1, AC-2)', () => {
  it.each([
    ['en', 'Planned vs Actual', 'Planned (v2)', 'Unplanned Attention'],
    ['uk', 'Заплановано й фактично', 'Заплановано (v2)', 'Незапланована увага'],
  ] as const)(
    'shows the one h2 and the table of the Current version with its Unplanned row in %s (AC-1)',
    async (locale, heading, planned, unplanned) => {
      readAttention.mockResolvedValue(TWO_VERSIONS);

      const { container } = await show(locale, { tab: 'comparison' });

      expect(container.querySelectorAll('h2')).toHaveLength(1);
      const table = screen.getByRole('table', { name: heading });
      expect(within(table).getByRole('columnheader', { name: planned })).toBeVisible();
      expect(within(table).getByRole('link', { name: 'Zebra' })).toBeVisible();
      expect(within(table).queryByRole('link', { name: 'Apple' })).toBeNull();
      expect(within(table).getByRole('rowheader', { name: new RegExp(unplanned) })).toBeVisible();
      expect(within(table).getByRole('link', { name: 'Walk the dog' })).toBeVisible();
      expect(screen.queryByText('load-error')).toBeNull();
    },
  );

  it('shows the Original table on a press of its pill and the Current one again on the other (AC-2)', async () => {
    readAttention.mockResolvedValue(TWO_VERSIONS);
    await show('en', { tab: 'comparison' });
    const user = userEvent.setup();
    expect(screen.getByRole('group', { name: 'Plan version to compare' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Current v2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Original v1' }));

    const table = screen.getByRole('table', { name: 'Planned vs Actual' });
    expect(within(table).getByRole('columnheader', { name: 'Planned (v1)' })).toBeVisible();
    expect(within(table).getByRole('link', { name: 'Apple' })).toBeVisible();
    expect(within(table).queryByRole('link', { name: 'Zebra' })).toBeNull();
    expect(screen.getByText('All recorded time went to the goals of this plan.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Current v2' }));
    expect(screen.getByRole('link', { name: 'Zebra' })).toBeVisible();
  });

  it('shows no pills when Original and Current are the same version (AC-2)', async () => {
    readAttention.mockResolvedValue(weekAttention());

    await show('en', { tab: 'comparison' });

    expect(screen.getByRole('table', { name: 'Planned vs Actual' })).toBeVisible();
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.queryByRole('button', { name: /^(Current|Original) v/ })).toBeNull();
  });

  it.each([
    ['a past week', PAST, '2026-11-09'],
    ['a past and finalized week', { ...PAST, finalized: true }, '2026-11-09'],
  ] as const)('shows the same table for %s (AC-1)', async (_name, patch, week) => {
    read.mockResolvedValue(weekView(patch));
    readAttention.mockResolvedValue(TWO_VERSIONS);

    const { container } = await show('en', { week, tab: 'comparison' });

    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(screen.getByRole('table', { name: 'Planned vs Actual' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Original v1' })).toBeVisible();
    expect(screen.queryByText('load-error')).toBeNull();
  });
});

describe('WeekTabGate on Comparison without actual data (US-06-11-web AC-5)', () => {
  const NO_TIME = weekAttention({
    trackedMinutes: 0,
    original: versionAttention({ version: 1, unplanned: null, goals: [] }),
    current: versionAttention({ version: 2, unplanned: null, goals: [] }),
  });
  const TITLE = 'No actual data';
  const TEXT =
    'No time is recorded for this week yet, so there is nothing to compare with the plan.';

  it('keeps the heading and the pills and shows the block instead of the table (AC-5)', async () => {
    readAttention.mockResolvedValue(NO_TIME);

    const { container } = await show('en', { tab: 'comparison' });

    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(screen.getByRole('group', { name: 'Plan version to compare' })).toBeVisible();
    expect(screen.getByText(TITLE)).toBeVisible();
    expect(screen.getByText(TEXT)).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    expect(container.textContent).not.toMatch(/%/);
  });

  it('shows the block under the Original pill too (AC-5)', async () => {
    readAttention.mockResolvedValue(NO_TIME);
    await show('en', { tab: 'comparison' });

    await userEvent.setup().click(screen.getByRole('button', { name: 'Original v1' }));

    expect(screen.getByText(TITLE)).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it.each([
    ['en', 'Go to Contributions', '/en/contributions'],
    ['uk', 'Перейти до Внесків', '/uk/contributions'],
  ] as const)(
    'links Contributions on the current week in %s (AC-5)',
    async (locale, link, href) => {
      readAttention.mockResolvedValue(weekAttention({ ...NO_TIME, original: NO_TIME.current }));

      await show(locale, { tab: 'comparison' });

      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href);
    },
  );

  it.each([
    ['a plannable future week', FUTURE, '2026-11-30'],
    ['a past week', PAST, '2026-11-09'],
    ['a finalized week', { ...PAST, finalized: true }, '2026-11-09'],
  ] as const)('shows the block and no link for %s (AC-5)', async (_name, patch, week) => {
    read.mockResolvedValue(weekView(patch));
    readAttention.mockResolvedValue(NO_TIME);

    await show('en', { week, tab: 'comparison' });

    expect(screen.getByText(TITLE)).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Go to Contributions' })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('WeekTabGate on Comparison without a confirmed plan (US-06-11-web AC-6)', () => {
  it.each([
    ['en', 'the current week', {}, '2026-11-23', 'Go to Plan', '/en/weekly-focus?week=2026-11-23'],
    [
      'uk',
      'a plannable future week',
      FUTURE,
      '2026-11-30',
      'Перейти до плану',
      '/uk/weekly-focus?week=2026-11-30',
    ],
    [
      'en',
      'a week beyond the range',
      BEYOND,
      '2027-01-11',
      'Go to Plan',
      '/en/weekly-focus?week=2027-01-11',
    ],
  ] as const)(
    'shows the no-plan block with a link to the Plan tab of the week in %s for %s (AC-6)',
    async (locale, _name, patch, week, link, href) => {
      read.mockResolvedValue(weekView(patch));
      readAttention.mockResolvedValue({ ...NO_PLAN, trackedMinutes: 90 });

      const { container } = await show(locale, { week, tab: 'comparison' });

      expect(container.querySelectorAll('h2')).toHaveLength(1);
      expect(
        screen.getByText(locale === 'en' ? 'No confirmed plan' : 'Немає підтвердженого плану'),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href);
      if (locale === 'en') expect(screen.getByText(LINK_TEXT)).toBeVisible();
      expect(container.querySelector('svg.lucide-chart-no-axes-column')).toBeInTheDocument();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByRole('group')).toBeNull();
      expect(container.textContent).not.toMatch(/100%|100\.0%|Unplanned/);
    },
  );

  it.each([
    ['a past week', PAST],
    ['a finalized week', { ...PAST, finalized: true }],
  ] as const)('shows the past text and no link for %s (AC-6)', async (_name, patch) => {
    read.mockResolvedValue(weekView(patch));
    readAttention.mockResolvedValue({ ...NO_PLAN, trackedMinutes: 90 });

    await show('en', { week: '2026-11-09', tab: 'comparison' });

    expect(screen.getByText(PAST_TEXT)).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows the no-plan block, not No Actual Data, when there is no plan and no time (AC-6)', async () => {
    readAttention.mockResolvedValue(NO_PLAN);

    await show('en', { tab: 'comparison' });

    expect(screen.getByText('No confirmed plan')).toBeVisible();
    expect(screen.queryByText('No actual data')).toBeNull();
  });

  it('keeps the History no-plan block as it is (AC-6)', async () => {
    readHistory.mockResolvedValue(planHistory({ items: [] }));

    await show('en', { tab: 'history' });

    expect(screen.getByText('Versions appear here after you confirm a weekly plan.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to Plan' })).toBeVisible();
  });
});

describe('WeekTabGate on Comparison when the read failed (US-06-11-web AC-6)', () => {
  it('keeps the one h2 and shows the Load error with no pills and no table (AC-6)', async () => {
    readAttention.mockResolvedValue(null);

    const { container } = await show('en', { tab: 'comparison' });

    const card = container.querySelector('.card.section-card') as HTMLElement;
    expect(screen.getByRole('heading', { level: 2, name: 'Planned vs Actual' })).toBeVisible();
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(within(card).getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('No confirmed plan')).toBeNull();
  });
});
