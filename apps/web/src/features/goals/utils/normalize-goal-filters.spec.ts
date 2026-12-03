import type { GoalListFilters, ProjectFilterOption } from '../types';
import { normalizeGoalFilters } from './normalize-goal-filters';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const projects: ProjectFilterOption[] = [
  { id: ID, name: 'Health Plan', archived: false },
  { id: '7c9e6679-7425-40de-944b-e07fc1f90ae7', name: 'Old', archived: true },
];
const parsed = (extra: Partial<GoalListFilters> = {}): GoalListFilters => ({
  view: 'active',
  ...extra,
});

describe('normalizeGoalFilters', () => {
  it('keeps a projectId that matches a Project (AC-4)', () => {
    expect(normalizeGoalFilters(parsed({ projectId: ID }), projects).projectId).toBe(ID);
  });

  it('compares lower-cased and returns the id of the option (AC-4)', () => {
    expect(normalizeGoalFilters(parsed({ projectId: ID.toUpperCase() }), projects).projectId).toBe(
      ID,
    );
  });

  it('keeps the id of an archived Project (AC-4)', () => {
    const id = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

    expect(normalizeGoalFilters(parsed({ projectId: id }), projects).projectId).toBe(id);
  });

  it('drops only the projectId that matches no Project (AC-4)', () => {
    const result = normalizeGoalFilters(
      parsed({
        view: 'all',
        status: 'completed',
        priority: '3',
        projectId: '11111111-1111-4111-8111-111111111111',
      }),
      projects,
    );

    expect(result).toEqual({ view: 'all', status: 'completed', priority: '3' });
    expect(result.projectId).toBeUndefined();
    expect('projectId' in result && result.projectId === '').toBe(false);
  });

  it('drops the projectId when the Projects could not be read (AC-4)', () => {
    expect(normalizeGoalFilters(parsed({ projectId: ID, status: 'active' }), null)).toEqual({
      view: 'active',
      status: 'active',
    });
  });

  it('keeps every other filter and never produces an empty string (AC-4)', () => {
    const result = normalizeGoalFilters(
      parsed({ view: 'archived', status: 'active', priority: '1' }),
      projects,
    );

    expect(result).toEqual({ view: 'archived', status: 'active', priority: '1' });
    expect(Object.values(result)).not.toContain('');
  });

  it('returns an absent filter as undefined (AC-4)', () => {
    const result = normalizeGoalFilters(parsed(), projects);

    expect(result.status).toBeUndefined();
    expect(result.projectId).toBeUndefined();
    expect(result.priority).toBeUndefined();
  });
});
