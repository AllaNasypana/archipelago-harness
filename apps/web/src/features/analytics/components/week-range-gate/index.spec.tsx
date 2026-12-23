import { render, screen } from '@testing-library/react';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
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

    expect(await WeekRangeGate(props('en'))).toBeNull();
  });
});
