import { requireTodayWeek } from '@/features/goals';
import { ContributionRangeTotal } from './contribution-range-total';
import { ContributionRangeTotalGate } from './contribution-range-total-gate';

vi.mock('@/features/goals', () => ({ requireTodayWeek: vi.fn() }));
vi.mock('./contribution-range-total', () => ({ ContributionRangeTotal: () => null }));

const week = vi.mocked(requireTodayWeek);
const WEEK = { today: '2026-11-25', weekStart: '2026-11-23', weekEnd: '2026-11-29' };

beforeEach(() => {
  week.mockReset().mockResolvedValue(WEEK);
});

describe('ContributionRangeTotalGate (US-04-06-web AC-1)', () => {
  it('reads the api week and renders the line with it (AC-1)', async () => {
    const element = await ContributionRangeTotalGate({ locale: 'uk' });

    expect(week).toHaveBeenCalledExactlyOnceWith('uk');
    expect(element?.type).toBe(ContributionRangeTotal);
    expect(element?.props).toEqual({ week: WEEK });
  });

  it('renders nothing when the week is unreadable (AC-1)', async () => {
    week.mockResolvedValue(null);

    await expect(ContributionRangeTotalGate({ locale: 'en' })).resolves.toBeNull();
  });

  it('lets a session redirect of the week read propagate (AC-1)', async () => {
    week.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ContributionRangeTotalGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
