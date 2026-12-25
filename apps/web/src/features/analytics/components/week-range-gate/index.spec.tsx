import { render, screen } from '@testing-library/react';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
import { reportShown } from '@/test/report-shown';
import { requireDashboard } from '../../utils/require-dashboard';
import { WeekRangeGate } from './index';

vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const read = vi.mocked(requireDashboard);
const props = (locale: 'en' | 'uk', period?: string) => ({
  locale,
  searchParams: Promise.resolve(period === undefined ? {} : { period }),
});

beforeEach(() => read.mockReset().mockResolvedValue(dashboardWeek()));

describe('WeekRangeGate', () => {
  it.each([
    ['en', 'Nov 23 – 29, 2026'],
    ['uk', '23–29 лист. 2026 р.'],
  ] as const)(
    "shows the answer's week in %s as the page subtitle (AC-1)",
    async (locale, range) => {
      render(await WeekRangeGate(props(locale)));

      const line = screen.getByText(range);
      expect(line.tagName).toBe('P');
      expect(line).toHaveClass('page-subtitle', 'numeric');
    },
  );

  it.each([
    ['previous', 'previous'],
    [undefined, undefined],
    ['next', null],
  ])('asks for the period of the URL value %s (AC-1, AC-7)', async (value, period) => {
    await WeekRangeGate(props('en', value));

    expect(read).toHaveBeenCalledWith('en', period);
  });

  it('shows nothing on a failed read (AC-6)', async () => {
    read.mockResolvedValue(null);

    const { container } = render(<>{await WeekRangeGate(props('en'))}</>);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('WeekRangeGate on a failed re-read (US-07-08-web AC-6)', () => {
  /** The range on screen, its read reported as the body's reporter would. */
  async function renderShown() {
    const view = render(<>{await WeekRangeGate(props('en'))}</>);
    reportShown();
    return {
      ...view,
      reread: async (next: DashboardWeek | null) => {
        read.mockResolvedValue(next);
        view.rerender(<>{await WeekRangeGate(props('en'))}</>);
      },
    };
  }

  it('keeps the earlier range', async () => {
    const view = await renderShown();

    await view.reread(null);

    expect(screen.getByText('Nov 23 – 29, 2026')).toBeVisible();
  });

  it('shows nothing once a save has outdated the range', async () => {
    const view = await renderShown();
    reportDashboardSave();

    await view.reread(null);

    expect(view.container).toBeEmptyDOMElement();
  });

  it('shows nothing when it mounts with a failed read', async () => {
    reportShown();
    read.mockResolvedValue(null);

    const { container } = render(<>{await WeekRangeGate(props('en'))}</>);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the range of a new week', async () => {
    const view = await renderShown();

    await view.reread(dashboardWeek({ weekStart: '2026-11-30', weekEnd: '2026-12-06' }));

    expect(screen.getByText('Nov 30 – Dec 6, 2026')).toBeVisible();
  });
});
