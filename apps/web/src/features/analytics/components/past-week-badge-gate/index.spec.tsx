import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
import { renderWithI18n, TestProviders } from '@/test/render-with-i18n';
import { reportShown } from '@/test/report-shown';
import { requireDashboard } from '../../utils/require-dashboard';
import { PastWeekBadgeGate } from './index';

vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const read = vi.mocked(requireDashboard);
const props = (locale: 'en' | 'uk', period?: string) => ({
  locale,
  searchParams: Promise.resolve(period === undefined ? {} : { period }),
});
const LABELS = {
  en: {
    not_finalized: 'Past week · Not finalized',
    finalized: 'Past week · Finalized',
    outside_reflection: 'Past week',
  },
  uk: {
    not_finalized: 'Минулий тиждень · Не фіналізовано',
    finalized: 'Минулий тиждень · Фіналізовано',
    outside_reflection: 'Минулий тиждень',
  },
} as const;
const PLAN = { name: 'with a plan', patch: {} };
const NO_PLAN = { name: 'without a plan', patch: { current: null } };

beforeEach(() => read.mockReset());

describe('PastWeekBadgeGate (US-07-07-web)', () => {
  const cases = (['en', 'uk'] as const).flatMap((locale) =>
    (
      [
        ['not_finalized', PLAN],
        ['not_finalized', NO_PLAN],
        ['finalized', PLAN],
        ['finalized', NO_PLAN],
        ['outside_reflection', NO_PLAN],
      ] as const
    ).map(([finalization, plan]) => [locale, finalization, plan.name, plan.patch] as const),
  );

  it.each(cases)(
    'in %s for a %s week %s shows its badge (AC-1, AC-2, AC-4)',
    async (locale, finalization, _plan, patch) => {
      const week: DashboardWeek = dashboardWeek({ period: 'previous', ...patch });
      read.mockResolvedValue({ ...week, finalization });

      const { container } = renderWithI18n(
        <>{await PastWeekBadgeGate(props(locale, 'previous'))}</>,
        locale,
      );

      expect(container.textContent).toBe(LABELS[locale][finalization]);
      // Only the finalized badge has the lock, hidden from a screen reader.
      expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(
        finalization === 'finalized' ? 1 : 0,
      );
      expect(container.querySelectorAll('svg')).toHaveLength(finalization === 'finalized' ? 1 : 0);
      expect(read).toHaveBeenCalledWith(locale, 'previous');
    },
  );

  it.each([
    ['the Current Week with a plan', dashboardWeek()],
    ['the Current Week without a plan', dashboardWeek({ current: null })],
    ['a failed read', null],
  ])('renders nothing for %s (AC-5)', async (_name, week) => {
    read.mockResolvedValue(week);

    const { container } = renderWithI18n(<>{await PastWeekBadgeGate(props('en'))}</>);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('PastWeekBadgeGate on a failed re-read (US-07-08-web AC-6)', () => {
  /** The gate's output on screen, its read reported as the body's reporter would. */
  async function renderShown(week: DashboardWeek) {
    read.mockResolvedValue(week);
    const element = async () => <>{await PastWeekBadgeGate(props('en', 'previous'))}</>;
    const view = renderWithI18n(await element());
    reportShown();
    return {
      ...view,
      reread: async (next: DashboardWeek | null) => {
        read.mockResolvedValue(next);
        view.rerender(<TestProviders>{await element()}</TestProviders>);
      },
    };
  }
  const past = () => dashboardWeek({ period: 'previous' });

  it('keeps the earlier badge', async () => {
    const view = await renderShown(past());

    await view.reread(null);

    expect(view.container.textContent).toBe('Past week · Not finalized');
  });

  it('stays empty on the Current Week', async () => {
    const view = await renderShown(dashboardWeek());

    await view.reread(null);

    expect(view.container).toBeEmptyDOMElement();
  });

  it('shows nothing once a save has outdated the badge', async () => {
    const view = await renderShown(past());
    reportDashboardSave();

    await view.reread(null);

    expect(view.container).toBeEmptyDOMElement();
  });

  it('shows nothing when it mounts with a failed read', async () => {
    reportShown();
    read.mockResolvedValue(null);

    const { container } = renderWithI18n(<>{await PastWeekBadgeGate(props('en'))}</>);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the badge of the new answer', async () => {
    const view = await renderShown(past());

    await view.reread({ ...past(), weekStart: '2026-11-30', finalization: 'finalized' });

    expect(view.container.textContent).toBe('Past week · Finalized');
  });
});
