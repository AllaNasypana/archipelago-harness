import { screen, within } from '@testing-library/react';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
import { renderWithI18n } from '@/test/render-with-i18n';
import { requireDashboard } from '../../utils/require-dashboard';
import { SummaryGate } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const read = vi.mocked(requireDashboard);
const props = (locale: 'en' | 'uk', period?: string) => ({
  locale,
  searchParams: Promise.resolve(period === undefined ? {} : { period }),
});
const NAMES = { en: 'Summary', uk: 'Підсумок' } as const;

async function renderGate(week: DashboardWeek | null, locale: 'en' | 'uk' = 'en', period?: string) {
  read.mockResolvedValue(week);
  return renderWithI18n(<>{await SummaryGate(props(locale, period))}</>, locale);
}

/** Label, value and line of each card, as text. */
function cards(locale: 'en' | 'uk' = 'en') {
  const section = screen.getByRole('region', { name: NAMES[locale] });
  return [...section.querySelectorAll<HTMLElement>('dl > div')].map((card) =>
    [...card.children].map((child) => child.textContent),
  );
}

beforeEach(() => read.mockReset());

describe('SummaryGate values', () => {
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
    const current = { focus: 0, focusMinutes: 0, unplanned: 100, unplannedMinutes: 1230 };
    await renderGate(dashboardWeek({ current }), locale);

    expect(cards(locale)[1]?.slice(1)).toEqual([zero, line]);
    expect(cards(locale)[2]?.[1]).toBe(all);
  });

  it.each([
    ['en', '<0.1%'],
    ['uk', '<0,1%'],
  ] as const)('shows a share under 0.05 as %s %s (AC-2)', async (locale, share) => {
    const current = { focus: 0.03, focusMinutes: 1, unplanned: 99.97, unplannedMinutes: 3599 };
    await renderGate(dashboardWeek({ trackedMinutes: 3600, current }), locale);

    expect(cards(locale)[1]?.[1]).toBe(share);
  });
});

describe('SummaryGate without a value (AC-3)', () => {
  const noTime = { focus: null, focusMinutes: 0, unplanned: null, unplannedMinutes: 0 };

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

describe('SummaryGate on a failed read (AC-6)', () => {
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
