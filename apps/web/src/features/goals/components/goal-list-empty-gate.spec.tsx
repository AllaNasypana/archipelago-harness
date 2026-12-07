import { requireGoalListFilters } from '../utils/require-goal-list-filters';
import { requireHasAnyGoal } from '../utils/require-has-any-goal';
import { GoalListEmpty } from './goal-list-empty';
import { GoalListEmptyGate } from './goal-list-empty-gate';
import { GoalListEmptyWhen } from './goal-list-empty-when';
import { GoalListError } from './goal-list-error';
import { GoalListFilteredEmpty } from './goal-list-filtered-empty';

vi.mock('../utils/require-goal-list-filters', () => ({ requireGoalListFilters: vi.fn() }));
vi.mock('../utils/require-has-any-goal', () => ({ requireHasAnyGoal: vi.fn() }));
vi.mock('./goal-list-empty-when', () => ({ GoalListEmptyWhen: () => null }));
vi.mock('./goal-list-empty', () => ({ GoalListEmpty: () => null }));
vi.mock('./goal-list-error', () => ({ GoalListError: () => null }));
vi.mock('./goal-list-filtered-empty', () => ({ GoalListFilteredEmpty: () => null }));

const filtersRead = vi.mocked(requireGoalListFilters);
const anyRead = vi.mocked(requireHasAnyGoal);
const searchParams = Promise.resolve({});
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

function state(filters: object) {
  filtersRead.mockResolvedValue({
    filters: filters as never,
    projects: [],
    parsed: { ...filters, projectId: ID } as never,
  });
}

/** The block inside the client wrapper, and the filters the wrapper was built for. */
async function render(locale: 'en' | 'uk' = 'en') {
  const element = (await GoalListEmptyGate({ locale, searchParams })) as {
    type: unknown;
    props: { filters: unknown; children: { type: unknown; props: unknown } };
  };
  return { wrapper: element, block: element.props.children };
}

beforeEach(() => {
  filtersRead.mockReset();
  anyRead.mockReset().mockResolvedValue(true);
  state({ view: 'active' });
});

describe('GoalListEmptyGate', () => {
  it('reads the filters with the locale and wraps the block in GoalListEmptyWhen with the parsed filters (AC-3, AC-6)', async () => {
    state({ view: 'archived' });

    const { wrapper } = await render('uk');

    expect(filtersRead).toHaveBeenCalledExactlyOnceWith('uk', searchParams);
    expect(wrapper.type).toBe(GoalListEmptyWhen);
    expect(wrapper.props.filters).toEqual({ view: 'archived', projectId: ID });
  });

  it.each(['en', 'uk'] as const)(
    'shows "No archived goals" with Clear filters for view=archived alone in %s, with no hasAnyGoal read (AC-6)',
    async (locale) => {
      state({ view: 'archived' });

      const { block } = await render(locale);

      expect(block.type).toBe(GoalListFilteredEmpty);
      expect(block.props).toEqual({ locale, kind: 'archived', clearHref: `/${locale}/goals` });
      expect(anyRead).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['view=all alone', { view: 'all' }],
    ['view=archived with a status', { view: 'archived', status: 'completed' }],
    ['a status', { view: 'active', status: 'active' }],
    ['a Project', { view: 'active', projectId: ID }],
    ['a priority', { view: 'active', priority: '2' }],
  ])(
    'shows "No goals match these filters" with Clear for %s, with no hasAnyGoal read (AC-6)',
    async (_name, filters) => {
      state(filters);

      const { block } = await render();

      expect(block.type).toBe(GoalListFilteredEmpty);
      expect(block.props).toEqual({ locale: 'en', kind: 'filtered', clearHref: '/en/goals' });
      expect(anyRead).not.toHaveBeenCalled();
    },
  );

  it('with no filter reads hasAnyGoal once: true shows "No goals match these filters" without Clear (AC-6)', async () => {
    anyRead.mockResolvedValue(true);

    const { block } = await render();

    expect(anyRead).toHaveBeenCalledExactlyOnceWith('en');
    expect(block.type).toBe(GoalListFilteredEmpty);
    expect(block.props).toEqual({ locale: 'en', kind: 'filtered', clearHref: null });
  });

  it('with no filter and no Goal at all shows "No goals yet" (AC-6)', async () => {
    anyRead.mockResolvedValue(false);

    const { block } = await render('uk');

    expect(anyRead).toHaveBeenCalledExactlyOnceWith('uk');
    expect(block.type).toBe(GoalListEmpty);
    expect(block.props).toEqual({ locale: 'uk' });
  });

  it('shows the error block when hasAnyGoal failed (AC-6)', async () => {
    anyRead.mockResolvedValue(null);

    const { block } = await render();

    expect(block.type).toBe(GoalListError);
  });

  it('lets a session redirect propagate (AC-6)', async () => {
    anyRead.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListEmptyGate({ locale: 'en', searchParams })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });

  it('lets a session redirect of the filters read propagate (AC-6)', async () => {
    filtersRead.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListEmptyGate({ locale: 'en', searchParams })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });
});
