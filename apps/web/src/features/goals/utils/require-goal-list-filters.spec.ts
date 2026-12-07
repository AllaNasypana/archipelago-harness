// @vitest-environment node
import { requireAllProjects } from './require-all-projects';
import { requireGoalListFilters } from './require-goal-list-filters';

vi.mock('./require-all-projects', () => ({ requireAllProjects: vi.fn() }));

const read = vi.mocked(requireAllProjects);
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const projects = [
  { id: ID, name: 'Health Plan', archived: false },
  { id: '7c9e6679-7425-40de-944b-e07fc1f90ae7', name: 'Old', archived: true },
];
const sp = (record: Record<string, string | string[] | undefined>) => Promise.resolve(record);

beforeEach(() => {
  read.mockReset().mockResolvedValue(projects);
});

describe('requireGoalListFilters', () => {
  it('reads the Projects with the locale and returns them (AC-1)', async () => {
    const result = await requireGoalListFilters('uk', sp({}));

    expect(read).toHaveBeenCalledExactlyOnceWith('uk');
    expect(result.projects).toEqual(projects);
  });

  it('returns the default state for no parameters (AC-3)', async () => {
    const { filters } = await requireGoalListFilters('en', sp({}));

    expect(filters).toEqual({ view: 'active' });
    expect(filters.status).toBeUndefined();
  });

  it('parses and normalizes a combination, keeping the known Project (AC-2, AC-3)', async () => {
    const { filters } = await requireGoalListFilters(
      'en',
      sp({ view: 'all', status: 'completed', projectId: ID.toUpperCase(), priority: '2' }),
    );

    expect(filters).toEqual({
      view: 'all',
      status: 'completed',
      projectId: ID,
      priority: '2',
    });
  });

  it('drops a projectId that matches no Project and keeps the rest (AC-4)', async () => {
    const { filters } = await requireGoalListFilters(
      'en',
      sp({ status: 'active', projectId: '11111111-1111-4111-8111-111111111111' }),
    );

    expect(filters).toEqual({ view: 'active', status: 'active' });
  });

  it('drops a projectId when the Projects could not be read (AC-4)', async () => {
    read.mockResolvedValue(null);

    const result = await requireGoalListFilters('en', sp({ projectId: ID, priority: '1' }));

    expect(result.projects).toBeNull();
    expect(result.filters).toEqual({ view: 'active', priority: '1' });
  });

  it.each([
    [{ view: 'nope' }, { view: 'active' }],
    [{ status: 'x', priority: '9' }, { view: 'active' }],
    [{ view: ['all', 'archived'] }, { view: 'active' }],
    [
      { status: ['active', 'completed'], priority: '3' },
      { view: 'active', priority: '3' },
    ],
    [{ projectId: 'junk' }, { view: 'active' }],
  ])('treats an invalid value as no filter and never throws (AC-4)', async (query, expected) => {
    const { filters } = await requireGoalListFilters('en', sp(query));

    expect(filters).toEqual(expected);
  });

  it('lets a session redirect from the Projects read propagate (AC-5)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(requireGoalListFilters('en', sp({}))).rejects.toThrow('NEXT_REDIRECT');
  });

  it('also returns the schema-parsed filters before the Project normalization (AC-3)', async () => {
    const unknown = '11111111-1111-4111-8111-111111111111';

    const result = await requireGoalListFilters(
      'en',
      sp({ status: 'active', projectId: unknown.toUpperCase() }),
    );

    expect(result.parsed).toEqual({ view: 'active', status: 'active', projectId: unknown });
    expect(result.filters).toEqual({ view: 'active', status: 'active' });
  });
});
