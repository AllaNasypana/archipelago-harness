import { requireAllProjects, requireGoals, requireTodayWeek } from '@/features/goals';
import { ContributionClearFocus } from './contribution-clear-focus';
import { ContributionFilterBar } from './contribution-filter-bar';
import { ContributionFilterGate } from './contribution-filter-gate';

vi.mock('@/features/goals', () => ({
  requireTodayWeek: vi.fn(),
  requireAllProjects: vi.fn(),
  requireGoals: vi.fn(),
}));
vi.mock('./contribution-filter-bar', () => ({ ContributionFilterBar: () => null }));
vi.mock('./contribution-clear-focus', () => ({ ContributionClearFocus: () => null }));

const week = vi.mocked(requireTodayWeek);
const projectsRead = vi.mocked(requireAllProjects);
const goalsRead = vi.mocked(requireGoals);
const WEEK = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const projects = [{ id: 'p-1', name: 'Health Plan', archived: false }];
const goals = [{ id: 'g-1', name: 'Run', archived: false, project: { id: 'p-1' } }];

beforeEach(() => {
  week.mockReset().mockResolvedValue(WEEK);
  projectsRead.mockReset().mockResolvedValue(projects);
  goalsRead.mockReset().mockResolvedValue(goals as never);
});

describe('ContributionFilterGate (AC-1, AC-2, AC-6c)', () => {
  it('reads the week, every Project and every Goal, and renders the bar with them (AC-1, AC-2)', async () => {
    const element = await ContributionFilterGate({ locale: 'uk' });

    expect(week).toHaveBeenCalledExactlyOnceWith('uk');
    expect(projectsRead).toHaveBeenCalledExactlyOnceWith('uk');
    expect(goalsRead).toHaveBeenCalledExactlyOnceWith('uk', { view: 'all' });
    expect(element?.type).toBe(ContributionFilterBar);
    expect(element?.props).toEqual({ week: WEEK, projects, goals });
  });

  it('renders no bar, only the focus carrier, when today is unreadable (AC-6c)', async () => {
    week.mockResolvedValue(null);

    const element = await ContributionFilterGate({ locale: 'en' });

    expect(element?.type).toBe(ContributionClearFocus);
    expect(element?.props).toEqual({ locale: 'en' });
  });

  it('gives the bar no Projects when they could not be read (AC-1)', async () => {
    projectsRead.mockResolvedValue(null);

    const element = await ContributionFilterGate({ locale: 'en' });

    expect(element?.type).toBe(ContributionFilterBar);
    expect(element?.props).toEqual({ week: WEEK, projects: [], goals });
  });

  it('gives the bar no Goals when they could not be read (AC-1)', async () => {
    goalsRead.mockResolvedValue(null);

    const element = await ContributionFilterGate({ locale: 'en' });

    expect(element?.props).toEqual({ week: WEEK, projects, goals: [] });
  });

  it.each([
    ['today', week],
    ['Projects', projectsRead],
    ['Goals', goalsRead],
  ])('lets a session redirect of the %s read propagate (AC-1)', async (_name, read) => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ContributionFilterGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
