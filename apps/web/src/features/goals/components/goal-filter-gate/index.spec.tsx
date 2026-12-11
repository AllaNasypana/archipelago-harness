import { requireGoalListFilters } from '../../utils/require-goal-list-filters';
import { requireNoGoalsYet } from '../../utils/require-no-goals-yet';
import { GoalFilterBar } from '../goal-filter-bar';
import { GoalFilterGate } from './index';

vi.mock('../../utils/require-goal-list-filters', () => ({ requireGoalListFilters: vi.fn() }));
vi.mock('../../utils/require-no-goals-yet', () => ({ requireNoGoalsYet: vi.fn() }));
vi.mock('../goal-filter-bar', () => ({ GoalFilterBar: () => null }));

const filtersRead = vi.mocked(requireGoalListFilters);
const noGoals = vi.mocked(requireNoGoalsYet);
const projects = [{ id: 'p-1', name: 'Health Plan', archived: false }];
const filters = { view: 'all', status: 'completed' } as const;
const searchParams = Promise.resolve({ view: 'all' });

beforeEach(() => {
  filtersRead.mockReset().mockResolvedValue({ filters, projects, parsed: filters });
  noGoals.mockReset().mockResolvedValue(false);
});

describe('GoalFilterGate', () => {
  it('renders the bar with the Project options (AC-1, AC-5)', async () => {
    const element = await GoalFilterGate({ locale: 'uk', searchParams });

    expect(filtersRead).toHaveBeenCalledExactlyOnceWith('uk', searchParams);
    expect(noGoals).toHaveBeenCalledExactlyOnceWith('uk', filters);
    expect(element?.type).toBe(GoalFilterBar);
    expect(element?.props).toEqual({ projects });
  });

  it('renders nothing only when the Workspace has no Goal (AC-5)', async () => {
    noGoals.mockResolvedValue(true);

    expect(await GoalFilterGate({ locale: 'en', searchParams })).toBeNull();
  });

  it('keeps the bar when the check failed (AC-5)', async () => {
    noGoals.mockResolvedValue(null);

    expect((await GoalFilterGate({ locale: 'en', searchParams }))?.type).toBe(GoalFilterBar);
  });

  it('renders the bar with no options when the Projects could not be read (AC-5, C6)', async () => {
    filtersRead.mockResolvedValue({
      filters: { view: 'active' },
      projects: null,
      parsed: { view: 'active' },
    });

    const element = await GoalFilterGate({ locale: 'en', searchParams });

    expect(element?.type).toBe(GoalFilterBar);
    expect(element?.props).toEqual({ projects: [] });
  });

  it('lets a session redirect propagate (AC-5)', async () => {
    filtersRead.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalFilterGate({ locale: 'en', searchParams })).rejects.toThrow('NEXT_REDIRECT');
  });
});
