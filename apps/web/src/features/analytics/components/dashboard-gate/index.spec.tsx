import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { requireEligibleGoals } from '@/features/focus';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { dashboardVersion, dashboardWeek, noTimeVersion } from '@/test/fixtures/dashboard-week';
import { renderWithI18n } from '@/test/render-with-i18n';
import { requireDashboard } from '../../utils/require-dashboard';
import { requireNextStep } from '../../utils/require-next-step';
import { DashboardGate } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));
vi.mock('../../utils/require-next-step', () => ({ requireNextStep: vi.fn() }));
vi.mock('@/features/focus', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/focus')>()),
  requireEligibleGoals: vi.fn(),
}));

const read = vi.mocked(requireDashboard);
const eligible = vi.mocked(requireEligibleGoals);
const nextStep = vi.mocked(requireNextStep);
const props = (locale: 'en' | 'uk', period?: string) => ({
  locale,
  searchParams: Promise.resolve(period === undefined ? {} : { period }),
});
const NAMES = { en: 'Summary', uk: 'Підсумок' } as const;

async function renderGate(week: DashboardWeek | null, locale: 'en' | 'uk' = 'en', period?: string) {
  read.mockResolvedValue(week);
  return renderWithI18n(<>{await DashboardGate(props(locale, period))}</>, locale);
}

/** Label, value and line of each card, as text. */
function cards(locale: 'en' | 'uk' = 'en') {
  const section = screen.getByRole('region', { name: NAMES[locale] });
  return [...section.querySelectorAll<HTMLElement>('dl > div')].map((card) =>
    [...card.children].map((child) => child.textContent),
  );
}

beforeEach(() => {
  read.mockReset();
  eligible.mockReset();
  nextStep.mockReset().mockResolvedValue({ kind: 'plan' });
});

describe('DashboardGate values', () => {
  it.each([
    [
      'en',
      [
        ['Tracked Time', '20 h 30 min', 'All time recorded this week, planned or not'],
        ['Focus Attention', '60.0%', '12 h 18 min on the goals of the plan'],
        ['Unplanned Attention', '40.0%', '8 h 12 min outside the plan'],
      ],
    ],
    [
      'uk',
      [
        ['Записаний час', '20 год 30 хв', 'Увесь час, записаний цього тижня, запланований чи ні'],
        ['Увага на фокусі', '60,0%', '12 год 18 хв на цілі плану'],
        ['Незапланована увага', '40,0%', '8 год 12 хв поза планом'],
      ],
    ],
  ] as const)(
    'shows the three cards and no other figure in %s (AC-2)',
    async (locale, expected) => {
      await renderGate(dashboardWeek(), locale);

      expect(cards(locale)).toEqual(expected);
      expect(screen.queryByRole('progressbar')).toBeNull();
    },
  );

  it.each([
    ['en', 'All time recorded that week, planned or not'],
    ['uk', 'Увесь час, записаний того тижня, запланований чи ні'],
  ] as const)('says "that week" on the Previous Week in %s (AC-2)', async (locale, line) => {
    await renderGate(dashboardWeek({ period: 'previous' }), locale, 'previous');

    expect(cards(locale)[0]?.[2]).toBe(line);
    expect(read).toHaveBeenCalledWith(locale, 'previous');
  });

  it('asks with null for an invalid period (AC-7)', async () => {
    await renderGate(dashboardWeek(), 'en', 'next');

    expect(read).toHaveBeenCalledWith('en', null);
  });

  it.each([
    ['en', '0.0%', '0 min on the goals of the plan', '100.0%'],
    ['uk', '0,0%', '0 хв на цілі плану', '100,0%'],
  ] as const)('shows a real zero as a value in %s (AC-2)', async (locale, zero, line, all) => {
    const current = dashboardVersion({
      focus: 0,
      focusMinutes: 0,
      unplanned: 100,
      unplannedMinutes: 1230,
    });
    await renderGate(dashboardWeek({ current }), locale);

    expect(cards(locale)[1]?.slice(1)).toEqual([zero, line]);
    expect(cards(locale)[2]?.[1]).toBe(all);
  });

  it.each([
    ['en', '<0.1%'],
    ['uk', '<0,1%'],
  ] as const)('shows a share under 0.05 as %s %s (AC-2)', async (locale, share) => {
    const current = dashboardVersion({
      focus: 0.03,
      focusMinutes: 1,
      unplanned: 99.97,
      unplannedMinutes: 3599,
    });
    await renderGate(dashboardWeek({ trackedMinutes: 3600, current }), locale);

    expect(cards(locale)[1]?.[1]).toBe(share);
  });
});

describe('DashboardGate without a value (AC-3)', () => {
  const noTime = noTimeVersion();

  it.each([
    ['en', 'no plan with time', { current: null }, '20 h 30 min', 'No confirmed plan'],
    ['en', 'no plan, no time', { trackedMinutes: 0, current: null }, '0 min', 'No confirmed plan'],
    ['en', 'a plan, no time', { trackedMinutes: 0, current: noTime }, '0 min', 'No actual data'],
    ['uk', 'no plan with time', { current: null }, '20 год 30 хв', 'Немає підтвердженого плану'],
    [
      'uk',
      'a plan, no time',
      { trackedMinutes: 0, current: noTime },
      '0 хв',
      'Немає фактичних даних',
    ],
  ] as const)(
    'in %s with %s shows a dash and the reason (AC-3)',
    async (locale, _n, patch, tracked, reason) => {
      await renderGate(dashboardWeek(patch), locale);

      const section = screen.getByRole('region', { name: NAMES[locale] });
      const [time, focus, unplanned] = [...section.querySelectorAll<HTMLElement>('dl > div')];
      expect(time?.children[1]?.textContent).toBe(tracked);
      for (const card of [focus, unplanned]) {
        const [value, line] = card!.querySelectorAll<HTMLElement>('dd');
        expect(within(value!).getByText('—')).toHaveAttribute('aria-hidden', 'true');
        expect(value!.querySelector('.sr-only')?.textContent).toBe(reason);
        expect(line?.textContent).toBe(reason);
      }
      expect(section.textContent).not.toContain('%');
    },
  );
});

describe('DashboardGate on a failed read (AC-6)', () => {
  it.each([
    [
      'en',
      'The dashboard could not be loaded',
      'Nothing is shown, so that no outdated value is taken for a current one.',
      'Try again',
    ],
    [
      'uk',
      'Не вдалося завантажити дашборд',
      'Нічого не показано, щоб застаріле значення не було сприйняте як поточне.',
      'Спробувати ще раз',
    ],
  ] as const)(
    'shows the Load error in place of the cards in %s (AC-6)',
    async (locale, title, text, retry) => {
      await renderGate(null, locale);

      expect(screen.getByRole('heading', { level: 2, name: title })).toBeVisible();
      expect(screen.getByText(text)).toBeVisible();
      expect(screen.getByRole('button', { name: retry })).toBeEnabled();
      expect(screen.queryByRole('region', { name: NAMES[locale] })).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(document.body.textContent).not.toMatch(/No actual data|Немає фактичних даних|%/);
    },
  );
});

const COMPARISON = { en: 'Attention Comparison', uk: 'Порівняння уваги' } as const;
const comparison = (locale: 'en' | 'uk') =>
  screen.getByRole('region', { name: COMPARISON[locale] });

describe('DashboardGate section order (AC-1, AC-5, AC-7)', () => {
  it.each([
    ['with a plan', {}],
    ['without a plan', { current: null }],
  ])('draws the Summary cards before the comparison %s (AC-1, AC-5)', async (_name, patch) => {
    await renderGate(dashboardWeek(patch));

    const summary = screen.getByRole('region', { name: NAMES.en });
    expect(summary.compareDocumentPosition(comparison('en'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('draws the Focus Goals after the comparison (AC-1)', async () => {
    await renderGate(dashboardWeek());

    const focus = screen.getByRole('region', { name: 'Focus Goals (v1)' });
    expect(comparison('en').compareDocumentPosition(focus)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});

const NO_PLAN = {
  en: {
    pills: ['Current Plan', 'Original Plan'],
    current: 'No weekly plan',
    withTime: 'Time is recorded this week, but there is no confirmed plan to compare it with.',
    previous: 'No confirmed plan',
    previousText: 'That week ended without a confirmed plan. A plan cannot be added afterwards.',
  },
  uk: {
    pills: ['Поточний план', 'Початковий план'],
    current: 'Немає тижневого плану',
    withTime: 'Цього тижня записано час, але немає підтвердженого плану, з яким його порівняти.',
    previous: 'Немає підтвердженого плану',
    previousText: 'Той тиждень завершився без підтвердженого плану. Додати план пізніше не можна.',
  },
} as const;

/** The previous week of the current week of the fixture. */
const PREVIOUS = { period: 'previous', weekStart: '2026-11-16', weekEnd: '2026-11-22' } as const;
const PREVIOUS_HREF = 'contributions?from=2026-11-16&to=2026-11-22';
const PREVIOUS_LINK = {
  en: 'View the contributions of that week',
  uk: 'Переглянути внески того тижня',
} as const;
const STATUSES = ['not_finalized', 'finalized', 'outside_reflection'] as const;

describe('DashboardGate without a plan (AC-5)', () => {
  const cases = (['en', 'uk'] as const).flatMap((locale) =>
    STATUSES.map((finalization) => [locale, finalization] as const),
  );

  it.each(cases)(
    'in %s on the previous week, %s, links to its Contributions only with time (US-07-07-web AC-3)',
    async (locale, finalization) => {
      const text = NO_PLAN[locale];
      for (const [trackedMinutes, tracked, expected] of [
        [
          1230,
          locale === 'en' ? '20 h 30 min' : '20 год 30 хв',
          [[PREVIOUS_LINK[locale], `/${locale}/${PREVIOUS_HREF}`]],
        ],
        [0, locale === 'en' ? '0 min' : '0 хв', []],
      ] as const) {
        const week = dashboardWeek({ ...PREVIOUS, trackedMinutes, current: null });
        const view = await renderGate({ ...week, finalization }, locale, 'previous');

        expect(cards(locale)[0]?.[1]).toBe(tracked);
        const section = within(comparison(locale));
        expect(section.getByRole('heading', { level: 2, name: COMPARISON[locale] })).toBeVisible();
        expect(section.getByText(text.previous)).toBeVisible();
        expect(section.getByText(text.previousText)).toBeVisible();
        const buttons = screen.getAllByRole('button');
        expect(buttons.map((button) => button.textContent)).toEqual(text.pills);
        for (const button of buttons) {
          expect(button).toBeDisabled();
          expect(button).toHaveAttribute('aria-pressed', 'false');
        }
        expect(screen.queryByRole('table')).toBeNull();
        expect(links()).toEqual(expected);
        view.unmount();
      }
    },
  );
});

describe('DashboardGate on a failed read shows one error block (AC-7)', () => {
  it('has no table, no pills and no comparison (AC-7)', async () => {
    await renderGate(null);

    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('region', { name: COMPARISON.en })).toBeNull();
  });
});

type EligibleGoals = NonNullable<Awaited<ReturnType<typeof requireEligibleGoals>>>;
// Only the number of Goals decides the link.
const oneGoal = [{ id: 'goal-1' }] as unknown as EligibleGoals;

const missing = [{ kind: 'missing_activity' as const }];
const MISSING = 'The week has a confirmed plan, but no time is recorded yet.';
const ADD_HREF = '/en/contributions?dialog=add';

/** A week without tracked time: two versions, each with Missing Activity. */
const idleWeek = () =>
  dashboardWeek({
    trackedMinutes: 0,
    original: noTimeVersion({ version: 1, insights: missing }),
    current: noTimeVersion({ version: 2, insights: missing }),
  });

const insights = () => within(screen.getByRole('region', { name: 'Insights' }));

describe('DashboardGate Insights (US-07-05-web)', () => {
  it('draws the Insights after the Focus Goals (AC-1)', async () => {
    await renderGate(dashboardWeek());

    const focus = screen.getByRole('region', { name: 'Focus Goals (v1)' });
    const section = screen.getByRole('region', { name: 'Insights' });
    expect(focus.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('draws no Insights without a plan in the current week (AC-3)', async () => {
    await renderGate(dashboardWeek({ current: null }));

    expect(screen.queryByRole('region', { name: 'Insights' })).toBeNull();
  });

  it('draws no Insights and reads no eligible Goal without a plan, previous week (AC-3, AC-5)', async () => {
    await renderGate(dashboardWeek({ period: 'previous', current: null }), 'en', 'previous');

    expect(screen.queryByRole('region', { name: 'Insights' })).toBeNull();
    expect(eligible).not.toHaveBeenCalled();
  });

  it('links Missing Activity to Add Contribution under both versions (AC-4, AC-5)', async () => {
    const user = userEvent.setup();
    eligible.mockResolvedValue(oneGoal);
    await renderGate(idleWeek());
    const link = () => insights().getByRole('link', { name: 'Add Contribution' });

    expect(link()).toHaveAttribute('href', ADD_HREF);
    await user.click(screen.getByRole('button', { name: 'Original Plan v1' }));

    expect(link()).toHaveAttribute('href', ADD_HREF);
    expect(eligible).toHaveBeenCalledTimes(1);
    expect(eligible).toHaveBeenCalledWith('en');
  });

  it.each([
    ['no eligible Goal', [] as EligibleGoals],
    ['a failed read of the eligible Goals', null],
  ])('keeps the text without a link and the rest of the page on %s (AC-5)', async (_n, goals) => {
    eligible.mockResolvedValue(goals);
    await renderGate(idleWeek());

    expect(insights().getByText(MISSING)).toBeVisible();
    expect(insights().queryByRole('link')).toBeNull();
    expect(screen.getByRole('region', { name: NAMES.en })).toBeVisible();
    expect(screen.getByRole('table', { name: COMPARISON.en })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Focus Goals (v2)' })).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(eligible).toHaveBeenCalledTimes(1);
  });

  it('reads no eligible Goal on the Previous Week without time (AC-4, AC-5)', async () => {
    eligible.mockResolvedValue(oneGoal);
    const week = { ...idleWeek(), period: 'previous', finalization: 'not_finalized' } as const;
    await renderGate(week, 'en', 'previous');

    expect(
      insights().getByText('That week has a confirmed plan, but no time is recorded.'),
    ).toBeVisible();
    expect(insights().queryByRole('link')).toBeNull();
    expect(eligible).not.toHaveBeenCalled();
  });

  it('reads no eligible Goal in a current week with time (AC-5)', async () => {
    await renderGate(dashboardWeek());

    expect(insights().getByText(/Nothing stands out this week/)).toBeVisible();
    expect(eligible).not.toHaveBeenCalled();
  });

  it('reads no eligible Goal after a failed Dashboard read (AC-5)', async () => {
    await renderGate(null);

    expect(eligible).not.toHaveBeenCalled();
  });
});

/** Name and address of every link of the page, in document order. */
const links = () =>
  screen.queryAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]);

describe('DashboardGate next step with tracked time (US-07-06-web)', () => {
  const contributions = {
    en: ['View the contributions of this week', '/en/contributions'],
    uk: ['Переглянути внески цього тижня', '/uk/contributions'],
  } as const;

  it.each([
    ['en', 'plan', ['Create Weekly Plan', '/en/weekly-focus?week=2026-11-23']],
    ['uk', 'plan', ['Створити тижневий план', '/uk/weekly-focus?week=2026-11-23']],
    ['en', 'goals', ['Go to Goals', '/en/goals?view=all']],
    ['en', 'projects', ['Go to Projects', '/en/projects?status=all']],
  ] as const)(
    'in %s for the step %s shows the block with it and the Contributions link (AC-1)',
    async (locale, kind, step) => {
      nextStep.mockResolvedValue({ kind });
      await renderGate(dashboardWeek({ current: null }), locale);

      expect(links()).toEqual([step, contributions[locale]]);
      const section = comparison(locale);
      expect(within(section).getAllByRole('link')).toHaveLength(2);
      expect(within(section).getByText(NO_PLAN[locale].current)).toBeVisible();
      expect(within(section).getByText(NO_PLAN[locale].withTime)).toBeVisible();
      const pills = within(section).getAllByRole('button');
      expect(pills.map((pill) => pill.textContent)).toEqual(NO_PLAN[locale].pills);
      for (const pill of pills) {
        expect(pill).toBeDisabled();
        expect(pill).toHaveAttribute('aria-pressed', 'false');
      }
      const summary = screen.getByRole('region', { name: NAMES[locale] });
      expect(summary.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(nextStep).toHaveBeenCalledExactlyOnceWith(locale, true);
    },
  );

  it('keeps the cards and the Contributions link alone when the step is not known (AC-6)', async () => {
    nextStep.mockResolvedValue(null);
    await renderGate(dashboardWeek({ current: null }));

    expect(links()).toEqual([contributions.en]);
    expect(screen.getByRole('region', { name: NAMES.en })).toBeVisible();
    expect(within(comparison('en')).getByText(NO_PLAN.en.current)).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('asks for the step only on a current week without a plan (AC-6)', async () => {
    await renderGate(dashboardWeek({ current: null }));
    expect(nextStep).toHaveBeenCalledExactlyOnceWith('en', true);
    nextStep.mockClear();

    await renderGate(dashboardWeek({ period: 'previous', current: null }), 'en', 'previous');
    await renderGate(dashboardWeek());
    await renderGate(null);

    expect(nextStep).not.toHaveBeenCalled();
  });
});

describe('DashboardGate Empty Dashboard (US-07-06-web)', () => {
  const idle = () => dashboardWeek({ trackedMinutes: 0, current: null });
  const heading = (name: string) => screen.getByRole('heading', { level: 2, name });

  /** The cards with no time, then the one block: no comparison and no version pills. */
  function expectEmptyDashboard(title: string) {
    const summary = screen.getByRole('region', { name: NAMES.en });
    expect(cards()[0]?.[1]).toBe('0 min');
    expect(summary.compareDocumentPosition(heading(title))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByRole('region', { name: COMPARISON.en })).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(nextStep).toHaveBeenCalledExactlyOnceWith('en', false);
  }

  it('offers Create Weekly Plan and Add Contribution for an eligible Goal (AC-2)', async () => {
    await renderGate(idle());

    expectEmptyDashboard('Nothing is planned or recorded this week');
    expect(
      screen.getByText(
        'Choose the goals to focus on this week, or record the time you have already spent.',
      ),
    ).toBeVisible();
    expect(links()).toEqual([
      ['Create Weekly Plan', '/en/weekly-focus?week=2026-11-23'],
      ['Add Contribution', ADD_HREF],
    ]);
  });

  const alpha = { id: 'p-1', name: 'Alpha' };
  const beta = { id: 'p-2', name: 'Beta' };

  it.each([
    [
      'no Project (AC-3)',
      { kind: 'first_project' },
      'Start with your first project',
      ['Create First Project', '/en/projects/create'],
    ],
    [
      'one Project without a Goal (AC-4)',
      { kind: 'first_goal', projects: [alpha] },
      '“Alpha” has no goals yet',
      ['Create First Goal', '/en/goals/create?projectId=p-1'],
    ],
    [
      'several Projects without a Goal (AC-4)',
      { kind: 'first_goal', projects: [alpha, beta] },
      'Your 2 projects have no goals yet',
      ['Create First Goal', '/en/goals/create'],
    ],
    [
      'no eligible Goal (AC-5)',
      { kind: 'goals' },
      'No active goals',
      ['Go to Goals', '/en/goals?view=all'],
    ],
    [
      'no Active Project (AC-5)',
      { kind: 'projects' },
      'No active projects',
      ['Go to Projects', '/en/projects?status=all'],
    ],
  ] as const)('offers one link with %s', async (_name, step, title, link) => {
    nextStep.mockResolvedValue(
      step.kind === 'first_goal' ? { kind: step.kind, projects: [...step.projects] } : step,
    );
    await renderGate(idle());

    expectEmptyDashboard(title);
    expect(links()).toEqual([link]);
    // Only the single Project is named; a list of Projects is not drawn.
    expect(document.body.textContent).not.toContain('Beta');
  });

  it('shows the Load error alone when the step is not known (AC-6)', async () => {
    nextStep.mockResolvedValue(null);
    await renderGate(idle());

    expect(heading('The dashboard could not be loaded')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(screen.queryByRole('region', { name: NAMES.en })).toBeNull();
    expect(links()).toEqual([]);
  });
});

const NOTICES = {
  en: {
    not_finalized: [
      'That week is not finalized',
      'The plan is read-only. Contributions of that week can still change, and the values here change with them.',
    ],
    finalized: ['That week is finalized', 'Its plan and recorded time are locked.'],
  },
  uk: {
    not_finalized: [
      'Той тиждень не фіналізовано',
      'План доступний лише для перегляду. Внески того тижня ще можна змінювати, і значення тут зміняться разом із ними.',
    ],
    finalized: ['Той тиждень фіналізовано', 'Його план і записаний час заблоковано.'],
  },
} as const;
const BEFORE_FIRST_WEEK = {
  en: 'That week is before your first week in Archipelago, so it has no review.',
  uk: 'Той тиждень передує вашому першому тижню в Archipelago, тож рефлексії для нього немає.',
} as const;
const PLANS = [
  ['with a plan', {}],
  ['without a plan', { current: null }],
] as const;

const follows = (first: HTMLElement, second: HTMLElement) =>
  expect(first.compareDocumentPosition(second)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
const noLine = (locale: 'en' | 'uk') =>
  expect(screen.queryByText(BEFORE_FIRST_WEEK[locale])).toBeNull();

/** The one `status` of the body: its title and description, above the Summary. */
function expectBanner(locale: 'en' | 'uk', finalization: 'not_finalized' | 'finalized') {
  const banner = screen.getByRole('status');
  const [title, description] = NOTICES[locale][finalization];
  expect(within(banner).getByRole('heading', { level: 2 })).toHaveTextContent(title);
  expect(banner.textContent).toBe(title + description);
  follows(banner, screen.getByRole('region', { name: NAMES[locale] }));
}

describe('DashboardGate past week notice (US-07-07-web)', () => {
  const banners = (['en', 'uk'] as const).flatMap((locale) =>
    (['not_finalized', 'finalized'] as const).flatMap((finalization) =>
      PLANS.map(([plan, patch]) => [locale, finalization, plan, patch] as const),
    ),
  );

  it.each(banners)(
    'in %s for a %s week %s shows its banner above the Summary (AC-1, AC-2)',
    async (locale, finalization, _plan, patch) => {
      const week = dashboardWeek({ ...PREVIOUS, ...patch });
      await renderGate({ ...week, finalization }, locale, 'previous');

      expectBanner(locale, finalization);
      noLine(locale);
    },
  );

  it('has no link that edits in a not finalized week with a plan (AC-1)', async () => {
    const insights = [{ kind: 'underallocated_plan' as const, unallocated: 20 }];
    const version = dashboardVersion({ insights });
    await renderGate(dashboardWeek({ ...PREVIOUS, current: version }), 'en', 'previous');

    expectBanner('en', 'not_finalized');
    for (const name of [NAMES.en, COMPARISON.en, 'Focus Goals (v1)', 'Insights']) {
      expect(screen.getByRole('region', { name })).toBeVisible();
    }
    expect(
      screen.getByText('20% of Planned Attention is not allocated to any goal.'),
    ).toBeVisible();
    expect(new Set(links().map(([, href]) => href))).toEqual(
      new Set(['/en/goals/goal-1', '/en/goals/goal-2', '/en/goals/goal-9']),
    );
  });

  it.each(['en', 'uk'] as const)(
    'in %s says why a week before the first week of use has no review (AC-4)',
    async (locale) => {
      for (const [, patch] of PLANS) {
        const week = dashboardWeek({ ...PREVIOUS, ...patch });
        const finalization = 'outside_reflection';
        const view = await renderGate({ ...week, finalization }, locale, 'previous');

        const line = screen.getByText(BEFORE_FIRST_WEEK[locale]);
        follows(line, screen.getByRole('region', { name: NAMES[locale] }));
        expect(screen.queryByRole('status')).toBeNull();
        view.unmount();
      }
    },
  );

  it.each([
    ['the Current Week with a plan', dashboardWeek()],
    ['the Current Week without a plan', dashboardWeek({ current: null })],
    ['the Load error', null],
  ])('shows neither banner nor line on %s (AC-5)', async (_name, week) => {
    // The same page does draw the banner for a previous week.
    const view = await renderGate(dashboardWeek(PREVIOUS), 'en', 'previous');
    expectBanner('en', 'not_finalized');
    view.unmount();

    await renderGate(week);

    expect(screen.queryByRole('status')).toBeNull();
    noLine('en');
  });
});
