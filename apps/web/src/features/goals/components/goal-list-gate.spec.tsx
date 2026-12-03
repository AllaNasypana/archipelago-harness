import { requireGoalListFilters } from '../utils/require-goal-list-filters';
import { requireGoals } from '../utils/require-goals';
import { requireHasAnyGoal } from '../utils/require-has-any-goal';
import { GoalListEmpty } from './goal-list-empty';
import { GoalListError } from './goal-list-error';
import { GoalListFilteredEmpty } from './goal-list-filtered-empty';
import { GoalListGate } from './goal-list-gate';
import { GoalTable } from './goal-table';

vi.mock('../utils/require-goal-list-filters', () => ({ requireGoalListFilters: vi.fn() }));
vi.mock('../utils/require-goals', () => ({ requireGoals: vi.fn() }));
vi.mock('../utils/require-has-any-goal', () => ({ requireHasAnyGoal: vi.fn() }));
vi.mock('./goal-table', () => ({ GoalTable: () => null }));
vi.mock('./goal-list-empty', () => ({ GoalListEmpty: () => null }));
vi.mock('./goal-list-error', () => ({ GoalListError: () => null }));
vi.mock('./goal-list-filtered-empty', () => ({ GoalListFilteredEmpty: () => null }));

const filtersRead = vi.mocked(requireGoalListFilters);
const read = vi.mocked(requireGoals);
const anyRead = vi.mocked(requireHasAnyGoal);
const projects = [{ id: 'p-1', name: 'Health Plan', archived: false }];
const goals = [
  {
    id: 'g-1',
    name: 'Run a marathon',
    description: null,
    priority: 'P1',
    status: 'active',
    archived: false,
    progress: 40,
    deadline: null,
    version: 1,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
] as const;
const searchParams = Promise.resolve({});
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

function state(filters: Parameters<typeof requireGoals>[1], withProjects: unknown = projects) {
  filtersRead.mockResolvedValue({ filters, projects: withProjects as never });
}

beforeEach(() => {
  filtersRead.mockReset();
  state({ view: 'active' });
  read.mockReset().mockResolvedValue([...goals]);
  anyRead.mockReset().mockResolvedValue(true);
});

describe('GoalListGate', () => {
  it.each(['en', 'uk'] as const)(
    'reads the filters and the Goals with them and renders the table in the given order for %s (AC-2, AC-3)',
    async (locale) => {
      state({ view: 'active', status: 'completed' });

      const element = await GoalListGate({ locale, searchParams });

      expect(filtersRead).toHaveBeenCalledExactlyOnceWith(locale, searchParams);
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, { view: 'active', status: 'completed' });
      expect(element.type).toBe(GoalTable);
      expect(element.props).toMatchObject({ locale, goals, showArchivedBadge: false });
    },
  );

  it.each([
    [{ view: 'active' }],
    [{ view: 'all', status: 'completed', priority: '2' }],
    [{ view: 'archived', projectId: ID }],
  ] as const)(
    'passes the normalized filters %j to the table for the Edit links (AC-1)',
    async (filters) => {
      state({ ...filters });

      const element = await GoalListGate({ locale: 'en', searchParams });

      expect(element.type).toBe(GoalTable);
      expect(element.props).toMatchObject({ filters });
    },
  );

  it.each([
    ['active', false],
    ['archived', false],
    ['all', true],
  ] as const)('passes showArchivedBadge for view=%s → %s (AC-5)', async (view, badge) => {
    state({ view });

    const element = await GoalListGate({ locale: 'en', searchParams });

    expect(element.type).toBe(GoalTable);
    expect((element.props as { showArchivedBadge: boolean }).showArchivedBadge).toBe(badge);
  });

  it('makes no second read when the default read has rows (AC-5)', async () => {
    await GoalListGate({ locale: 'en', searchParams });

    expect(anyRead).not.toHaveBeenCalled();
  });

  it('renders the error block when the Projects could not be read (AC-5, C6)', async () => {
    state({ view: 'active' }, null);

    const element = await GoalListGate({ locale: 'en', searchParams });

    expect(element.type).toBe(GoalListError);
  });

  it('renders the error block, never a table, when the Goals read failed (AC-5)', async () => {
    read.mockResolvedValue(null);

    const element = await GoalListGate({ locale: 'en', searchParams });

    expect(element.type).toBe(GoalListError);
  });

  it('makes no second read when the Goals read failed (AC-5)', async () => {
    read.mockResolvedValue(null);

    await GoalListGate({ locale: 'en', searchParams });

    expect(anyRead).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'shows "No archived goals" with Clear filters for an empty view=archived alone in %s (AC-5)',
    async (locale) => {
      state({ view: 'archived' });
      read.mockResolvedValue([]);

      const element = await GoalListGate({ locale, searchParams });

      expect(element.type).toBe(GoalListFilteredEmpty);
      expect(element.props).toEqual({ locale, kind: 'archived', clearHref: `/${locale}/goals` });
      expect(anyRead).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['view=all alone', { view: 'all' }],
    ['view=archived with a status', { view: 'archived', status: 'completed' }],
    ['a status', { view: 'active', status: 'active' }],
    ['a Project', { view: 'active', projectId: ID }],
    ['a priority', { view: 'active', priority: '2' }],
  ] as const)(
    'shows "No goals match these filters" with Clear for %s (AC-5)',
    async (_n, filters) => {
      state(filters);
      read.mockResolvedValue([]);

      const element = await GoalListGate({ locale: 'en', searchParams });

      expect(element.type).toBe(GoalListFilteredEmpty);
      expect(element.props).toEqual({ locale: 'en', kind: 'filtered', clearHref: '/en/goals' });
      expect(anyRead).not.toHaveBeenCalled();
    },
  );

  it('shows "No goals yet" for an empty default view when the Workspace has no Goal (AC-5)', async () => {
    read.mockResolvedValue([]);
    anyRead.mockResolvedValue(false);

    const element = await GoalListGate({ locale: 'uk', searchParams });

    expect(anyRead).toHaveBeenCalledExactlyOnceWith('uk');
    expect(element.type).toBe(GoalListEmpty);
    expect(element.props).toEqual({ locale: 'uk' });
  });

  it('shows "No goals match these filters" without Clear for an empty default view when some Goal exists (AC-5)', async () => {
    read.mockResolvedValue([]);
    anyRead.mockResolvedValue(true);

    const element = await GoalListGate({ locale: 'en', searchParams });

    expect(element.type).toBe(GoalListFilteredEmpty);
    expect(element.props).toEqual({ locale: 'en', kind: 'filtered', clearHref: null });
  });

  it('shows the error block when the second read failed (AC-5)', async () => {
    read.mockResolvedValue([]);
    anyRead.mockResolvedValue(null);

    const element = await GoalListGate({ locale: 'en', searchParams });

    expect(element.type).toBe(GoalListError);
  });

  it('lets a session redirect propagate and returns nothing (AC-5)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListGate({ locale: 'en', searchParams })).rejects.toThrow('NEXT_REDIRECT');
  });

  it('lets a session redirect of the second read propagate (AC-5)', async () => {
    read.mockResolvedValue([]);
    anyRead.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListGate({ locale: 'en', searchParams })).rejects.toThrow('NEXT_REDIRECT');
  });
});
