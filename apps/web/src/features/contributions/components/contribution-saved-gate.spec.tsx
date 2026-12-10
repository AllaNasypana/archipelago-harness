import { requireTodayWeek } from '@/features/goals';
import { ContributionSavedGate } from './contribution-saved-gate';
import { ContributionSavedLine } from './contribution-saved-line';

vi.mock('@/features/goals', () => ({ requireTodayWeek: vi.fn() }));
vi.mock('./contribution-saved-line', () => ({ ContributionSavedLine: () => null }));

const week = vi.mocked(requireTodayWeek);
const WEEK = { today: '2026-11-25', weekStart: '2026-11-23', weekEnd: '2026-11-29' };

beforeEach(() => {
  week.mockReset().mockResolvedValue(WEEK);
});

describe('ContributionSavedGate (AC-1, AC-4)', () => {
  it('reads the api week for the locale and renders the line with it (AC-1)', async () => {
    const element = await ContributionSavedGate({ locale: 'uk' });

    expect(week).toHaveBeenCalledExactlyOnceWith('uk');
    expect(element.type).toBe(ContributionSavedLine);
    expect(element.props).toMatchObject({ locale: 'uk', currentWeek: WEEK });
  });

  it('renders the line with a null week when the week is unreadable, so it shows nothing (AC-1)', async () => {
    week.mockResolvedValue(null);

    const element = await ContributionSavedGate({ locale: 'en' });

    expect(element.type).toBe(ContributionSavedLine);
    expect(element.props).toMatchObject({ currentWeek: null });
  });
});
