import { editGoalHref } from './edit-goal-href';
import { goalListHref } from './goal-list-href';
import type { GoalListFilters } from '../types';

const PROJECT = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';

describe('editGoalHref (AC-1)', () => {
  it.each(['en', 'uk'] as const)('adds only from=list for the default filters in %s', (locale) => {
    expect(editGoalHref(locale, 'g-1', { view: 'active' })).toBe(
      `/${locale}/goals/g-1/edit?from=list`,
    );
  });

  it.each<[string, GoalListFilters, string]>([
    ['view archived', { view: 'archived' }, 'view=archived'],
    ['view all', { view: 'all' }, 'view=all'],
    ['status', { view: 'active', status: 'completed' }, 'status=completed'],
    ['project', { view: 'active', projectId: PROJECT }, `projectId=${PROJECT}`],
    ['priority', { view: 'active', priority: '3' }, 'priority=3'],
  ])('carries the %s filter after from=list', (_name, filters, query) => {
    expect(editGoalHref('en', 'g-1', filters)).toBe(`/en/goals/g-1/edit?from=list&${query}`);
  });

  it('uses the keys and omissions of goalListHref for every filter at once', () => {
    const filters: GoalListFilters = {
      view: 'all',
      status: 'active',
      projectId: PROJECT,
      priority: '1',
    };
    const listQuery = goalListHref('en', filters).split('?')[1];

    expect(editGoalHref('en', 'g-1', filters)).toBe(`/en/goals/g-1/edit?from=list&${listQuery}`);
  });

  it('encodes nothing of the id into a query: the id is a path segment only', () => {
    expect(editGoalHref('en', 'g-1', { view: 'active' }).split('?')[0]).toBe('/en/goals/g-1/edit');
  });
});
