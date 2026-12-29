import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { getMessages } from '@/features/i18n';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { getWeekReview, type WeekReview } from '@/lib/api/get-week-review';
import {
  currentVersion,
  goalProgress,
  originalVersion,
  weekDays,
  weekGoalDays,
  weekProgress,
  comparedGoal,
  weekReview,
} from '@/test/fixtures/week-review';
import { answers, answersBff, failure } from '@/test/answers-bff';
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
let bff: ReturnType<typeof answersBff>;

afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  // Your Reflection reads its answers in the browser.
  bff = answersBff(answers('stored'));
  vi.stubGlobal('fetch', bff.fetch);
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
  const client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  const page = (gate: Awaited<ReturnType<typeof output>>) => (
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <button type="button">Elsewhere</button>
        {gate}
        <Toaster />
      </QueryClientProvider>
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

describe('WeekReviewGate Goal progress (US-08-14-web)', () => {
  const noPlan = { original: null, current: null };
  const weeklyAttention = [weekGoalDays({ days: weekDays(60, 30) })];
  const attention = () => screen.getByRole('region', { name: 'Weekly Attention' });
  const button = (name: string) => within(attention()).getByRole('button', { name });
  const chooseProgress = () => userEvent.setup().click(button('Goal progress'));
  /** Name, what the Progress cell reads and the Change of each row. */
  const values = () =>
    within(within(attention()).getByRole('table', { name: 'Weekly Attention' }))
      .getAllByRole('row')
      .slice(1)
      .map((row) => {
        const [progress, change] = within(row).getAllByRole('cell');
        return [
          within(row).getByRole('rowheader').textContent,
          progress!.querySelector('.sr-only')?.textContent,
          change!.textContent,
        ];
      });
  const given = [
    ['Read books', 'Start 20%, End 35%', '+15 pp'],
    ['Ship the app', 'Start 55%, End 45%', '−10 pp'],
  ];
  const oldSection = { name: /^Goal progress$/i };

  it.each([
    ['pending', 'a plan', {}],
    ['finalized', 'a plan', {}],
    ['pending', 'no plan', noPlan],
    ['finalized', 'no plan', noPlan],
  ] as const)(
    'has the rows of the review in a %s week with %s (AC-1)',
    async (status, _name, versions) => {
      await show(weekReview({ status, ...versions, weeklyAttention }));

      await chooseProgress();

      expect(values()).toEqual(given);
      expect(
        within(attention()).getByText(
          /^The progress of each goal from the start to the end of that week/,
        ),
      ).toBeInTheDocument();
    },
  );

  it('keeps the view and its rows when the Original is chosen (AC-3)', async () => {
    await show(weekReview({ weeklyAttention }));
    await chooseProgress();

    await userEvent.setup().click(pill('Original Plan v1'));

    expect(button('Goal progress')).toHaveAttribute('aria-pressed', 'true');
    expect(values()).toEqual(given);
  });

  it.each([
    ['a plan', {}],
    ['no plan', noPlan],
  ] as const)(
    'has no Goal Progress section in a week with %s and time (AC-4)',
    async (_name, versions) => {
      await show(weekReview({ ...versions, weeklyAttention }));

      expect(attention()).toBeInTheDocument();
      expect(screen.queryByRole('region', oldSection)).toBeNull();
      expect(screen.queryByRole('table', oldSection)).toBeNull();
    },
  );

  it.each([
    ['a plan', { original: versionWithoutTime(), current: versionWithoutTime() }, 1],
    ['no plan', noPlan, 0],
  ] as const)(
    'has no progress in a week with %s and no time, also with progress (AC-4)',
    async (_name, versions, tables) => {
      await show(weekReview({ trackedMinutes: 0, ...versions, progress: weekProgress() }));

      expect(screen.queryByRole('region', { name: 'Weekly Attention' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Goal progress' })).toBeNull();
      expect(screen.queryAllByRole('table')).toHaveLength(tables);
    },
  );

  /** Goal progress chosen, with Read books switched off before. */
  async function showChosen() {
    const view = await show(weekReview({ weeklyAttention }));
    await userEvent.setup().click(button('Read books'));
    await chooseProgress();
    return view;
  }

  it('keeps the view over a re-read, with the new values, and the filter (AC-7)', async () => {
    const { reread } = await showChosen();

    await reread(
      weekReview({
        weeklyAttention,
        progress: [goalProgress({ start: 35, end: 60, change: 25 })],
      }),
    );

    expect(button('Goal progress')).toHaveAttribute('aria-pressed', 'true');
    expect(values()).toEqual([['Read books', 'Start 35%, End 60%', '+25 pp']]);
    await userEvent.setup().click(button('By goal'));
    expect(button('Read books')).toHaveAttribute('aria-pressed', 'false');
  });

  it.each([
    ['a failed re-read', null],
    ['a re-read without time', weekReview({ weeklyAttention: [] })],
  ])('opens By day with every Goal on after %s (AC-7)', async (_name, gone) => {
    const { reread } = await showChosen();

    await reread(gone);
    await reread(weekReview({ weeklyAttention }));

    expect(button('By day')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Goal progress')).toHaveAttribute('aria-pressed', 'false');
    expect(button('Read books')).toHaveAttribute('aria-pressed', 'true');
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
        .getAllByRole('button', { name: /^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day:/ })
        .map((day) => day.getAttribute('aria-label')),
      ...within(within(attention()).getByRole('group', { name: 'Goals shown' }))
        .getAllByRole('button')
        .map((chip) => chip.textContent),
    ];
    const before = shown();
    expect(before).toHaveLength(8);

    await userEvent.setup().click(pill('Original Plan v1'));

    expect(shown()).toEqual(before);
  });
});

describe('WeekReviewGate Weekly Attention filter (US-08-05-web)', () => {
  const attention = () => screen.getByRole('region', { name: 'Weekly Attention' });
  const button = (name: string) => within(attention()).getByRole('button', { name });
  const chips = () =>
    within(within(attention()).getByRole('group', { name: 'Goals shown' })).getAllByRole('button');
  const chipStates = () =>
    chips().map((chip) => [chip.textContent, chip.getAttribute('aria-pressed')]);
  const bodyRows = () =>
    within(within(attention()).getByRole('table')).getAllByRole('row').slice(1);
  const rowNames = () => bodyRows().map((row) => within(row).getByRole('rowheader').textContent);
  const mondayOf = (row: number) =>
    within(bodyRows()[row]!).getAllByRole('cell')[0]!.querySelector('[aria-hidden="true"]')
      ?.textContent;
  const goal = (name: string, minutes = 10) =>
    weekGoalDays({ goalId: name, name, days: weekDays(minutes) });
  const ten = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const review = (...names: string[]) =>
    weekReview({ weeklyAttention: names.map((name) => goal(name)) });
  const isOn = (name: string) => button(name).getAttribute('aria-pressed') === 'true';
  const selectAll = () => button('Select all');

  async function showByGoal(...names: string[]) {
    const view = await show(review(...names));
    const user = userEvent.setup();
    await user.click(button('By goal'));
    return { ...view, user };
  }
  const expectCut = (...named: string[]) =>
    expect(chips().map((chip) => chip.textContent)).toEqual([...named, 'Other goals']);

  it('leaves the cards and the comparison as they are (AC-2)', async () => {
    await show(review('Read books', 'Ship the app'));
    const rest = () => [summary(), comparison()].map((part) => part.textContent);
    const before = rest();

    await userEvent.setup().click(button('Read books'));

    expect(isOn('Read books')).toBe(false);
    expect(rest()).toEqual(before);
  });

  it('keeps By goal and a switched-off Goal over new data (AC-5)', async () => {
    const { user, reread } = await showByGoal('A', 'B');
    await user.click(button('A'));

    await reread(weekReview({ weeklyAttention: [goal('A'), goal('B', 25)] }));

    expect(button('By goal')).toHaveAttribute('aria-pressed', 'true');
    expect(isOn('A')).toBe(false);
    expect(rowNames()).toEqual(['B']);
    expect(mondayOf(0)).toBe('25');
  });

  it('keeps a Goal off in its new place among the named ones (AC-5)', async () => {
    const { user, reread } = await showByGoal('A', 'B', 'C');
    await user.click(button('A'));

    await reread(review('B', 'C', 'A'));

    expect(chipStates()).toEqual([
      ['B', 'true'],
      ['C', 'true'],
      ['A', 'false'],
    ]);
    expect(rowNames()).toEqual(['B', 'C']);
  });

  it('lets Other goals decide for a Goal inside it, and keeps its own mark (AC-5)', async () => {
    const { user, reread } = await showByGoal('X', ...ten, 'Z');
    expectCut('X', ...ten.slice(0, 9));
    await user.click(button('X'));

    await reread(review(...ten, 'X', 'Z'));

    expect(isOn('Other goals')).toBe(true);
    expect(rowNames()).toEqual([...ten, 'Other goals']);
    expect(mondayOf(10)).toBe('20');

    await reread(review('X', ...ten, 'Z'));

    expect(isOn('X')).toBe(false);
  });

  it('shows a Goal that moves out of a switched-off Other goals (AC-5)', async () => {
    const { user, reread } = await showByGoal(...ten, 'X', 'Z');
    expectCut(...ten);
    await user.click(button('Other goals'));

    await reread(review('X', ...ten, 'Z'));

    expect(isOn('X')).toBe(true);
    expect(isOn('Other goals')).toBe(false);
  });

  it('shows a Goal that is new to the week (AC-5)', async () => {
    const { user, reread } = await showByGoal('A', 'B');
    await user.click(button('A'));

    await reread(review('N', 'A', 'B'));

    expect(chipStates()).toEqual([
      ['N', 'true'],
      ['A', 'false'],
      ['B', 'true'],
    ]);
  });

  it('applies the mark of a Goal and of Other goals that left and came back (AC-5)', async () => {
    const { user, reread } = await showByGoal(...ten, 'X', 'Z');
    expectCut(...ten);
    await user.click(button('A'));
    await user.click(button('Other goals'));

    await reread(review(...ten.slice(1)));
    await reread(review(...ten, 'X', 'Z'));

    expect(isOn('A')).toBe(false);
    expect(isOn('Other goals')).toBe(false);
  });

  it('keeps the focus on a chip that moves (AC-5)', async () => {
    const { reread } = await show(review('A', 'B', 'C'));
    const chip = button('A');
    act(() => chip.focus());

    await reread(review('B', 'C', 'A'));

    expect(chips().at(-1)).toBe(chip);
    expect(chip).toHaveFocus();
  });

  it('leaves Select all disabled for a mark without a chip, and keeps it (AC-3, AC-5)', async () => {
    const { user, reread } = await showByGoal('X', ...ten, 'Z');
    expectCut('X', ...ten.slice(0, 9));
    await user.click(button('X'));
    await reread(review(...ten, 'X', 'Z'));
    expect(selectAll()).toHaveAttribute('aria-disabled', 'true');
    act(() => selectAll().focus());

    await user.keyboard('{Enter}');
    await reread(review('X', ...ten, 'Z'));

    expect(isOn('X')).toBe(false);
  });

  it('removes with Select all also a mark without a chip (AC-3)', async () => {
    const { user, reread } = await showByGoal('X', ...ten, 'Z');
    expectCut('X', ...ten.slice(0, 9));
    await user.click(button('X'));
    await reread(review(...ten, 'X', 'Z'));
    await user.click(button('A'));

    await user.click(selectAll());
    await reread(review('X', ...ten, 'Z'));

    expect(isOn('X')).toBe(true);
    expect(rowNames()[0]).toBe('X');
  });

  it.each([
    ['a failed re-read', null],
    ['a re-read without time', weekReview({ weeklyAttention: [] })],
  ])('opens By day with every chip on after %s (AC-5)', async (_name, gone) => {
    const { user, reread } = await showByGoal('A', 'B');
    await user.click(button('A'));

    await reread(gone);
    await reread(review('A', 'B'));

    expect(button('By day')).toHaveAttribute('aria-pressed', 'true');
    expect(chipStates()).toEqual([
      ['A', 'true'],
      ['B', 'true'],
    ]);
  });
});

describe('WeekReviewGate named Goals (US-08-15-web AC-2, AC-3)', () => {
  const attention = () => screen.getByRole('region', { name: 'Weekly Attention' });
  const chips = () =>
    within(within(attention()).getByRole('group', { name: 'Goals shown' }))
      .getAllByRole('button')
      .map((chip) => chip.textContent);
  /** Twelve Goals with time, in the order of the api. */
  const names = 'ABCDEFGHIJKL'.split('');
  const weeklyAttention = names.map((name) =>
    weekGoalDays({ goalId: name, name, days: weekDays(10) }),
  );
  const planned = (...ids: string[]) => ids.map((goalId) => comparedGoal({ goalId, name: goalId }));

  it('names all eleven Goals of the Current Plan, also with the Original chosen (AC-3)', async () => {
    const eleven = names.slice(0, 11);
    await show(
      weekReview({
        weeklyAttention,
        current: currentVersion({ goals: planned(...eleven) }),
        original: originalVersion({ goals: planned('L') }),
      }),
    );
    expect(chips()).toEqual([...eleven, 'Other goals']);

    await userEvent.setup().click(pill('Original Plan v1'));

    expect(chips()).toEqual([...eleven, 'Other goals']);
  });

  it('names ten Goals of twelve in a week without a plan (AC-2)', async () => {
    await show(weekReview({ weeklyAttention, original: null, current: null }));

    expect(chips()).toEqual([...names.slice(0, 10), 'Other goals']);
  });
});

describe('WeekReviewGate Your Reflection (US-08-06-web AC-1, AC-5, AC-7)', () => {
  const reflection = () => screen.findByRole('region', { name: 'Your Reflection' });
  const noPlan = { original: null, current: null };

  it.each([
    ['en', 'a plan', {}],
    ['uk', 'a plan', {}],
    ['en', 'no plan', noPlan],
    ['uk', 'no plan', noPlan],
  ] as const)(
    'ends a pending week in %s with %s with three stored answers (AC-1)',
    async (locale, _name, versions) => {
      await show(weekReview(versions), locale);
      const messages = getMessages(locale).reflections.week;
      const text = messages.answers;

      const region = await screen.findByRole('region', { name: text.title });

      const box = await within(region).findByRole('textbox', { name: text.wentWell });
      expect(box).toHaveValue('stored');
      expect(within(region).getAllByRole('textbox')).toEqual([
        box,
        within(region).getByRole('textbox', { name: text.didNotGoAsPlanned }),
        within(region).getByRole('textbox', { name: text.willChangeNextWeek }),
      ]);
      expect(within(region).getByText(text.description)).toBeInTheDocument();
      const above = screen.getByRole('region', {
        name: getMessages(locale).dashboard.comparison.title,
      });
      expect(above.compareDocumentPosition(region)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(within(region).queryByText(text.saved, { exact: true })).toBeNull();
      expect(within(region).queryByText(text.saving, { exact: true })).toBeNull();
    },
  );

  it('shows the answers of a finalized week as text (US-08-09-web AC-4)', async () => {
    await show(weekReview({ status: 'finalized' }));

    const region = await screen.findByRole('region', { name: 'Your Reflection' });

    expect(await within(region).findByText('stored')).toBeInTheDocument();
    expect(within(region).queryByRole('textbox')).toBeNull();
    expect(bff.gets()).toHaveLength(1);
  });

  it('turns the fields into text on a week re-read as finalized (US-08-09-web AC-4)', async () => {
    const { reread } = await show();
    const box = await screen.findByRole('textbox', { name: 'What went well?' });
    act(() => box.focus());

    await reread(weekReview({ status: 'finalized' }));

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    const region = screen.getByRole('region', { name: 'Your Reflection' });
    expect(within(region).getByText('stored')).toBeInTheDocument();
    expect(title()).toHaveFocus();
  });

  it('keeps the fields and the text under the load error of a failed re-read (AC-5)', async () => {
    const { reread } = await show();
    await reflection();
    const box = await screen.findByRole('textbox', { name: 'What went well?' });
    await userEvent.setup().type(box, ' typed');

    await reread(null);

    expect(screen.getByRole('heading', { name: "Couldn't load the week" })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'What went well?' })).toBe(box);
    expect(box).toHaveValue('stored typed');
  });

  it('keeps the review when the answers cannot be read (AC-4)', async () => {
    bff.reply('GET', failure(500, 'unexpected'));
    await show();

    const region = await reflection();

    expect(await within(region).findByText("Couldn't load your answers")).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: /Try again/ })).toBeInTheDocument();
    expect(within(region).queryByRole('textbox')).toBeNull();
    expect(comparison()).toBeInTheDocument();
  });

  it('is not there when the first read of the review fails (AC-1)', async () => {
    const { reread } = await show(null);
    expect(screen.queryByRole('region', { name: 'Your Reflection' })).toBeNull();
    expect(bff.gets()).toHaveLength(0);

    await reread(weekReview());

    expect(await reflection()).toBeInTheDocument();
  });
});
