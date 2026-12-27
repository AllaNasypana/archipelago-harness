import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { getWeekReview, type WeekReview } from '@/lib/api/get-week-review';
import { attentionGoal } from '@/test/fixtures/week-attention';
import {
  currentVersion,
  goalProgress,
  originalVersion,
  weekDays,
  weekGoalDays,
  weekProgress,
  weekReview,
} from '@/test/fixtures/week-review';
import { TestProviders } from '@/test/render-with-i18n';
import { WeekReviewGate } from './week-review-gate';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh }),
  redirect: vi.fn(),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-week-review', () => ({ getWeekReview: vi.fn() }));

type Locale = 'en' | 'uk';
let finishRefresh: () => Promise<void>;

beforeEach(() => {
  vi.mocked(getWeekReview).mockReset();
  // A refresh that stays pending until the test ends it.
  refresh.mockReset().mockImplementation(() => {
    const pending = Promise.withResolvers<void>();
    finishRefresh = () => act(async () => pending.resolve());
    return pending.promise;
  });
});

/** What the gate renders for one read; `null` is a failed read. */
async function output(review: WeekReview | null, locale: Locale) {
  vi.mocked(getWeekReview).mockResolvedValue(
    review ? { ok: true, data: review } : { ok: false, status: 500, error: { code: 'unexpected' } },
  );
  return WeekReviewGate({ locale, week: '2026-11-16' });
}

async function show(review: WeekReview | null = weekReview(), locale: Locale = 'en') {
  const page = (gate: Awaited<ReturnType<typeof output>>) => (
    <TestProviders locale={locale}>
      <button type="button">Elsewhere</button>
      {gate}
      <Toaster />
    </TestProviders>
  );
  const view = render(page(await output(review, locale)));
  return {
    ...view,
    /** The next server output of the same page. */
    reread: async (next: WeekReview | null) => view.rerender(page(await output(next, locale))),
  };
}

const title = () => screen.getByRole('heading', { level: 1 });
const summary = () => screen.getByRole('region', { name: 'Summary' });
/** Label, value and line of each card, as text. */
const cards = (region = summary()) =>
  [...region.querySelectorAll<HTMLElement>('dl > div')].map((card) =>
    [...card.children].map((child) => child.textContent),
  );
const pill = (name: string) => screen.getByRole('button', { name });
const comparison = () => screen.getByRole('region', { name: 'Attention Comparison' });
const compared = () => within(comparison());
const progress = () => screen.getByRole('region', { name: 'Goal Progress' });
const rowOf = (name: RegExp) =>
  compared().getByRole('rowheader', { name }).closest('tr') as HTMLElement;
const cellsOf = (name: RegExp) => within(rowOf(name)).getAllByRole('cell');
const retryButton = () => screen.getByRole('button', { name: /Try again/ });
const readAs = (cell: HTMLElement) => cell.querySelector('.sr-only')?.textContent;

/** The Current Plan of a week without recorded time. */
const versionWithoutTime = () =>
  currentVersion({
    focus: null,
    focusMinutes: 0,
    unplanned: null,
    unplannedMinutes: 0,
    goals: currentVersion().goals.map((goal) => ({
      ...goal,
      minutes: 0,
      actual: null,
      deviation: null,
    })),
    unplannedGoals: [],
  });

const HEADER = {
  en: {
    dates: 'Nov 16 – 22, 2026',
    back: 'Weekly Reflection',
    pending: 'Pending Reflection',
    finalized: 'Finalized',
    pendingText:
      'Compare the plan with the recorded time, look at the progress of the goals and write your reflection.',
    finalizedText: 'The review of this week and your answers, as they were when it was finalized.',
  },
  uk: {
    dates: '16–22 лист. 2026 р.',
    back: 'Тижнева рефлексія',
    pending: 'Очікує рефлексії',
    finalized: 'Фіналізовано',
    pendingText:
      'Порівняйте план із записаним часом, перегляньте прогрес цілей і запишіть рефлексію.',
    finalizedText:
      'Огляд цього тижня та ваші відповіді — такими, якими вони були на момент фіналізації.',
  },
} as const;

describe('WeekReviewGate header and cards (AC-1)', () => {
  it.each([
    ['en', 'pending'],
    ['en', 'finalized'],
    ['uk', 'pending'],
    ['uk', 'finalized'],
  ] as const)(
    'shows in %s the dates and the status of a %s week (AC-1)',
    async (locale, status) => {
      await show(weekReview({ status }), locale);

      const text = HEADER[locale];
      expect(title()).toHaveTextContent(text.dates);
      expect(within(title()).getByText(text[status])).toBeInTheDocument();
      expect(screen.getByText(text[`${status}Text`])).toBeInTheDocument();
      expect(screen.getByRole('link', { name: text.back })).toHaveAttribute(
        'href',
        `/${locale}/reflection`,
      );
      expect(getWeekReview).toHaveBeenCalledExactlyOnceWith('2026-11-16');
    },
  );

  it('shows the figures of the api with the "that week" texts (AC-1)', async () => {
    await show();

    expect(cards()).toEqual([
      ['Tracked Time', '1 h 40 min', 'All time recorded that week, planned or not'],
      ['Focus Attention', '80.0%', '1 h 20 min on the goals of the plan'],
      ['Unplanned Attention', '20.0%', '20 min outside the plan'],
    ]);
  });
});

describe('WeekReviewGate versions (AC-2)', () => {
  it('changes the Goals, Planned, Δ, Focus and Unplanned, not Tracked Time (AC-2)', async () => {
    await show();
    const user = userEvent.setup();
    expect(pill('Current Plan v2')).toHaveAttribute('aria-pressed', 'true');
    expect(compared().getByRole('rowheader', { name: /Ship the app/ })).toBeInTheDocument();
    expect(cellsOf(/Read books/)[0]).toHaveTextContent('50%');

    await user.click(pill('Original Plan v1'));

    expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    expect(compared().queryByRole('rowheader', { name: /^Ship the app/ })).toBeNull();
    const [planned, , delta] = cellsOf(/Read books/);
    expect(planned).toHaveTextContent('100%');
    expect(delta).toHaveTextContent('−60.0 pp');
    expect(cards().map((card) => card[1])).toEqual(['1 h 40 min', '40.0%', '60.0%']);
    const unplannedDelta = cellsOf(/Unplanned Attention/)[2]!;
    expect(unplannedDelta).toHaveTextContent('—');
    expect(readAs(unplannedDelta)).toBe('Not compared');
  });

  it('has no pills when both versions have one number (AC-2)', async () => {
    await show(weekReview({ original: currentVersion() }));

    expect(compared().getByRole('rowheader', { name: /Ship the app/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Current Plan|Original Plan/ })).toBeNull();
  });

  it('keeps the Original chosen over a re-read and shows its new values (AC-2)', async () => {
    const { reread } = await show();
    await userEvent.setup().click(pill('Original Plan v1'));

    await reread(
      weekReview({
        trackedMinutes: 200,
        original: originalVersion({ focus: 70, focusMinutes: 140 }),
      }),
    );

    expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    expect(cards().map((card) => card[1])).toEqual(['3 h 20 min', '70.0%', '60.0%']);
  });
});

describe('WeekReviewGate shares (AC-3)', () => {
  it('reads a share of 0.04 as "<0.1%" in a card and the table, with the info (AC-3)', async () => {
    const [first, second] = currentVersion().goals;
    const current = currentVersion({
      focus: 0.04,
      focusMinutes: 1,
      unplanned: 99.96,
      unplannedMinutes: 2499,
      goals: [
        { ...first!, minutes: 1, actual: 0.04, deviation: -49.96 },
        { ...second!, minutes: 0, actual: 0, deviation: -50 },
      ],
    });
    await show(weekReview({ trackedMinutes: 2500, original: current, current }));

    expect(cards()[1]?.[1]).toBe('<0.1%');
    expect(cellsOf(/Read books/)[1]).toHaveTextContent('<0.1%');
    expect(screen.getByRole('button', { name: 'About rounding' })).toBeInTheDocument();
  });
});

describe('WeekReviewGate without a value (AC-4)', () => {
  const noPlan = { original: null, current: null };

  it.each([
    [100, '1 h 40 min', ['/en/contributions?from=2026-11-16&to=2026-11-22']],
    [0, '0 min', []],
  ])(
    'without a plan and with %d minutes says so (AC-4)',
    async (trackedMinutes, tracked, hrefs) => {
      await show(weekReview({ trackedMinutes, ...noPlan, progress: [goalProgress()] }));

      const none = ['—No confirmed plan', 'No confirmed plan'];
      expect(cards().map((card) => card.slice(1))).toEqual([
        [tracked, 'All time recorded that week, planned or not'],
        none,
        none,
      ]);
      const section = within(comparison());
      expect(section.getByText('No confirmed plan')).toBeInTheDocument();
      expect(
        section.getByText(
          'That week ended without a confirmed plan. A plan cannot be added afterwards.',
        ),
      ).toBeInTheDocument();
      for (const name of ['Current Plan', 'Original Plan']) expect(pill(name)).toBeDisabled();
      expect(section.queryAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
        hrefs,
      );
      expect(section.queryByRole('table')).toBeNull();
    },
  );

  it('keeps Planned and dashes the rest of a plan without time (AC-4)', async () => {
    const empty = versionWithoutTime();
    const { container } = await show(
      weekReview({ trackedMinutes: 0, original: empty, current: empty }),
    );

    expect(cards().map((card) => card[1])).toEqual(['0 min', '—No actual data', '—No actual data']);
    const [planned, actual, delta] = cellsOf(/Read books/);
    expect(planned).toHaveTextContent('50%');
    expect([readAs(actual!), readAs(delta!)]).toEqual(['No actual data', 'No actual data']);
    const [, unplannedActual, unplannedDelta] = cellsOf(/Unplanned Attention/);
    expect(readAs(unplannedActual!)).toBe('No actual data');
    expect(readAs(unplannedDelta!)).toBe('Not compared');
    const total = within(compared().getAllByRole('row').at(-1)!).getAllByRole('cell');
    expect(total.slice(1).map(readAs)).toEqual(['No actual data', 'No actual data']);
    expect(
      screen.getByText('No time is recorded for that week, so only the plan is shown.'),
    ).toBeInTheDocument();
    expect(container).not.toHaveTextContent('0.0%');
  });
});

describe('WeekReviewGate load error (AC-6)', () => {
  it.each([
    [
      'en',
      'Weekly Reflection',
      'Past week',
      "Couldn't load the week",
      'Check your connection and try again.',
      'Try again',
    ],
    [
      'uk',
      'Тижнева рефлексія',
      'Минулий тиждень',
      'Не вдалося завантажити тиждень',
      'Перевірте зʼєднання та спробуйте ще раз.',
      'Спробувати ще раз',
    ],
  ] as const)(
    'stands under the back link and the title in %s (AC-6)',
    async (locale, back, name, head, text, retry) => {
      await show(null, locale);

      // The exact name also says that there is no badge.
      expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: back })).toHaveAttribute(
        'href',
        `/${locale}/reflection`,
      );
      expect(screen.getByRole('heading', { level: 2, name: head })).toBeInTheDocument();
      expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: retry })).toBeInTheDocument();
      expect(screen.queryByText(HEADER[locale].pendingText)).toBeNull();
      expect(screen.queryByRole('region', { name: /Summary|Підсумок/ })).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByRole('button', { name: /Plan|план/ })).toBeNull();
      expect(document.querySelector('[data-sonner-toast]')).toBeNull();
    },
  );

  it('replaces a shown week, which opens at Current after the next success (AC-6)', async () => {
    const { reread } = await show();
    await userEvent.setup().click(pill('Original Plan v1'));

    await reread(null);

    expect(screen.getByRole('heading', { level: 1, name: 'Past week' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();

    await reread(weekReview());

    expect(pill('Current Plan v2')).toHaveAttribute('aria-pressed', 'true');
  });

  it('reads once for two presses, and again after a second failure (AC-6)', async () => {
    const { reread } = await show(null);
    const user = userEvent.setup();

    await user.click(retryButton());
    await user.click(retryButton());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(retryButton()).toHaveAttribute('aria-busy', 'true');
    expect(retryButton()).toHaveFocus();

    await reread(null);
    await finishRefresh();

    expect(retryButton()).not.toHaveAttribute('aria-busy');
    expect(retryButton()).toHaveFocus();
    await user.click(retryButton());
    expect(refresh).toHaveBeenCalledTimes(2);
    await finishRefresh();
  });
});

describe('WeekReviewGate focus after Try again (AC-7)', () => {
  async function pressRetry() {
    const view = await show(null);
    await userEvent.setup().click(retryButton());
    return view;
  }

  it('goes to the page title, which now has the dates (AC-7)', async () => {
    const { reread } = await pressRetry();
    const heading = document.getElementById(PAGE_TITLE_ID);

    await reread(weekReview());
    await finishRefresh();

    expect(title()).toBe(heading);
    expect(title()).toHaveTextContent(HEADER.en.dates);
    expect(title()).toHaveFocus();
  });

  it('is not moved when it was elsewhere (AC-7)', async () => {
    const { reread } = await pressRetry();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());

    await reread(weekReview());
    await finishRefresh();

    expect(title()).toHaveTextContent(HEADER.en.dates);
    expect(elsewhere).toHaveFocus();
  });
});

describe('WeekReviewGate Goal Progress (US-08-03-web)', () => {
  const noPlan = { original: null, current: null };
  const WITH_PLAN = /^The goals of the Original and the Current Plan\./;
  const WITHOUT_PLAN = /^The goals with time recorded or progress updated in that week\./;
  const progressRows = () =>
    within(progress())
      .getAllByRole('row')
      .map((row) => row.textContent);

  it.each([
    ['pending', 'a plan', {}],
    ['finalized', 'a plan', {}],
    ['pending', 'no plan', noPlan],
    ['finalized', 'no plan', noPlan],
  ] as const)(
    'stands after the comparison of a %s week with %s (AC-1)',
    async (status, _name, versions) => {
      await show(weekReview({ status, ...versions }));

      const order = comparison().compareDocumentPosition(progress());
      expect(order).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    },
  );

  it('keeps its Goals and values when the Original is chosen (AC-2)', async () => {
    const dropped = attentionGoal({ goalId: 'goal-3', name: 'Run', minutes: 0, actual: 0 });
    const original = originalVersion({
      goals: [{ ...dropped, plannedAttention: 100, deviation: -100 }],
    });
    await show(
      weekReview({
        original,
        progress: [...weekProgress(), goalProgress({ goalId: 'goal-3', name: 'Run' })],
      }),
    );
    const before = progressRows();
    expect(before).toHaveLength(4);
    expect(before[3]).toContain('Run');
    const comparedBefore = comparison().textContent;

    await userEvent.setup().click(pill('Original Plan v1'));

    expect(comparison().textContent).not.toBe(comparedBefore);
    expect(progressRows()).toEqual(before);
  });

  it('describes the Goals of a week without a plan and without time (AC-3)', async () => {
    await show(weekReview({ trackedMinutes: 0, ...noPlan }));

    expect(within(progress()).getByText(WITHOUT_PLAN)).toBeInTheDocument();
    expect(within(progress()).getByRole('table')).toBeInTheDocument();
  });

  it('describes the Goals of the plans in a week without time (AC-3)', async () => {
    const empty = versionWithoutTime();
    await show(weekReview({ trackedMinutes: 0, original: empty, current: empty }));

    expect(within(progress()).getByText(WITH_PLAN)).toBeInTheDocument();
    expect(within(progress()).getByRole('table')).toBeInTheDocument();
  });
});

describe('WeekReviewGate Weekly Attention (US-08-04-web AC-1)', () => {
  const noPlan = { original: null, current: null };
  const weeklyAttention = [weekGoalDays({ days: weekDays(60, 30) })];
  const attention = () => screen.getByRole('region', { name: 'Weekly Attention' });
  const queryAttention = () => screen.queryByRole('region', { name: 'Weekly Attention' });
  const follows = Node.DOCUMENT_POSITION_FOLLOWING;

  it.each([
    ['pending', 'a plan', {}],
    ['finalized', 'a plan', {}],
    ['pending', 'no plan', noPlan],
    ['finalized', 'no plan', noPlan],
  ] as const)(
    'stands between the cards and the comparison of a %s week with %s (AC-1)',
    async (status, _name, versions) => {
      await show(weekReview({ status, ...versions, weeklyAttention }));

      expect(summary().compareDocumentPosition(attention())).toBe(follows);
      expect(attention().compareDocumentPosition(comparison())).toBe(follows);
    },
  );

  it.each([
    ['a plan', {}],
    ['no plan', noPlan],
  ] as const)('is gone from a week with %s once it has no time (AC-1)', async (_name, versions) => {
    const { reread } = await show(weekReview({ ...versions, weeklyAttention }));
    expect(attention()).toBeInTheDocument();

    await reread(weekReview({ ...versions, weeklyAttention: [] }));

    expect(queryAttention()).toBeNull();
    expect(comparison()).toBeInTheDocument();
  });

  it('keeps its days and legend when the Original is chosen (AC-1)', async () => {
    await show(weekReview({ weeklyAttention }));
    const shown = () => [
      ...within(attention())
        .getAllByRole('button')
        .map((day) => day.getAttribute('aria-label')),
      ...within(attention())
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ];
    const before = shown();
    expect(before).toHaveLength(8);

    await userEvent.setup().click(pill('Original Plan v1'));

    expect(shown()).toEqual(before);
  });
});
