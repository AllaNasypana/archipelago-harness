import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { requireEligibleGoals } from '@/features/focus';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { dashboardVersion, dashboardWeek, noTimeVersion } from '@/test/fixtures/dashboard-week';
import { renderWithI18n } from '@/test/render-with-i18n';
import { requireDashboard } from '../../utils/require-dashboard';
import { DashboardGate } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));
vi.mock('@/features/focus', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/focus')>()),
  requireEligibleGoals: vi.fn(),
}));

const read = vi.mocked(requireDashboard);
const eligible = vi.mocked(requireEligibleGoals);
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
    withoutTime: 'There is no confirmed plan to compare with yet.',
    previous: 'No confirmed plan',
    previousText: 'That week ended without a confirmed plan. A plan cannot be added afterwards.',
  },
  uk: {
    pills: ['Поточний план', 'Початковий план'],
    current: 'Немає тижневого плану',
    withTime: 'Цього тижня записано час, але немає підтвердженого плану, з яким його порівняти.',
    withoutTime: 'Підтвердженого плану для порівняння ще немає.',
    previous: 'Немає підтвердженого плану',
    previousText: 'Той тиждень завершився без підтвердженого плану. Додати план пізніше не можна.',
  },
} as const;

describe('DashboardGate without a plan (AC-5)', () => {
  const cases = (['en', 'uk'] as const).flatMap((locale) =>
    (['current', 'previous'] as const).flatMap((period) =>
      [1230, 0].map((minutes) => [locale, period, minutes] as const),
    ),
  );

  it.each(cases)(
    'in %s on the %s week with %d minutes shows the block and two disabled pills (AC-5)',
    async (locale, period, trackedMinutes) => {
      await renderGate(dashboardWeek({ period, trackedMinutes, current: null }), locale, period);

      const text = NO_PLAN[locale];
      const section = within(comparison(locale));
      const [title, body] =
        period === 'previous'
          ? [text.previous, text.previousText]
          : [text.current, trackedMinutes ? text.withTime : text.withoutTime];
      expect(section.getByRole('heading', { level: 2, name: COMPARISON[locale] })).toBeVisible();
      expect(section.getByText(title)).toBeVisible();
      expect(section.getByText(body)).toBeVisible();
      const buttons = section.getAllByRole('button');
      expect(buttons.map((button) => button.textContent)).toEqual(text.pills);
      for (const button of buttons) {
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute('aria-pressed', 'false');
      }
      expect(screen.queryByRole('table')).toBeNull();
      expect(section.queryByRole('link')).toBeNull();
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

  it.each(['current', 'previous'] as const)(
    'draws no Insights and reads no eligible Goal without a plan, %s week (AC-3, AC-5)',
    async (period) => {
      await renderGate(dashboardWeek({ period, current: null }), 'en', period);

      expect(screen.queryByRole('region', { name: 'Insights' })).toBeNull();
      expect(eligible).not.toHaveBeenCalled();
    },
  );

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
    await renderGate({ ...idleWeek(), period: 'previous' }, 'en', 'previous');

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
