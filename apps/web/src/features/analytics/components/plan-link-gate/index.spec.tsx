import { screen } from '@testing-library/react';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
import { renderWithI18n } from '@/test/render-with-i18n';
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

    expect(await PlanLinkGate(props('en'))).toBeNull();
  });
});
