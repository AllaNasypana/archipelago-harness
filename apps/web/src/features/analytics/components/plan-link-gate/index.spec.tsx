import { screen } from '@testing-library/react';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
import { renderWithI18n, TestProviders } from '@/test/render-with-i18n';
import { reportShown } from '@/test/report-shown';
import { requireDashboard } from '../../utils/require-dashboard';
import { PlanLinkGate } from './index';

vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const read = vi.mocked(requireDashboard);
const props = (locale: 'en' | 'uk', period?: string) => ({
  locale,
  searchParams: Promise.resolve(period === undefined ? {} : { period }),
});

async function renderGate(week: DashboardWeek, locale: 'en' | 'uk', period?: string) {
  read.mockResolvedValue(week);
  renderWithI18n(<>{await PlanLinkGate(props(locale, period))}</>, locale);
}

beforeEach(() => read.mockReset());

describe('PlanLinkGate (AC-6)', () => {
  it.each([
    ['en', 'current', 'Edit Plan'],
    ['uk', 'current', 'Редагувати план'],
    ['en', 'previous', 'View Plan'],
    ['uk', 'previous', 'Переглянути план'],
  ] as const)(
    'in %s for the %s week links to the plan of that week as %s (AC-6)',
    async (locale, period, name) => {
      const weekStart = period === 'current' ? '2026-11-23' : '2026-11-16';
      await renderGate(dashboardWeek({ period, weekStart }), locale, period);

      expect(screen.getByRole('link', { name })).toHaveAttribute(
        'href',
        `/${locale}/weekly-focus?week=${weekStart}`,
      );
      expect(read).toHaveBeenCalledWith(locale, period);
    },
  );

  it.each([
    ['without a plan', dashboardWeek({ current: null })],
    ['on a failed read', null],
  ])('renders nothing %s (AC-6)', async (_name, week) => {
    read.mockResolvedValue(week);

    const { container } = renderWithI18n(<>{await PlanLinkGate(props('en'))}</>);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('PlanLinkGate on a failed re-read (US-07-08-web AC-6)', () => {
  /** The gate's output on screen, its read reported as the body's reporter would. */
  async function renderShown(week: DashboardWeek) {
    read.mockResolvedValue(week);
    const element = async () => <>{await PlanLinkGate(props('en'))}</>;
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
  const link = () => screen.queryByRole('link', { name: 'Edit Plan' });

  it('keeps the earlier link', async () => {
    const view = await renderShown(dashboardWeek());

    await view.reread(null);

    expect(link()).toHaveAttribute('href', '/en/weekly-focus?week=2026-11-23');
  });

  it('stays empty for a week without a plan', async () => {
    const view = await renderShown(dashboardWeek({ current: null }));

    await view.reread(null);

    expect(view.container).toBeEmptyDOMElement();
  });

  it('shows nothing once a save has outdated the link', async () => {
    const view = await renderShown(dashboardWeek());
    reportDashboardSave();

    await view.reread(null);

    expect(link()).toBeNull();
  });

  it('shows nothing when it mounts with a failed read', async () => {
    reportShown();
    read.mockResolvedValue(null);

    const { container } = renderWithI18n(<>{await PlanLinkGate(props('en'))}</>);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the link of a new week', async () => {
    const view = await renderShown(dashboardWeek());

    await view.reread(dashboardWeek({ weekStart: '2026-11-30', weekEnd: '2026-12-06' }));

    expect(link()).toHaveAttribute('href', '/en/weekly-focus?week=2026-11-30');
  });
});
