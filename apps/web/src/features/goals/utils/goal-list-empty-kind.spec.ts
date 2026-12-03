import type { GoalListFilters } from '../types';
import { goalListEmptyKind } from './goal-list-empty-kind';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('goalListEmptyKind', () => {
  it.each<[string, GoalListFilters, 'archived' | 'filtered' | 'default']>([
    ['the default state', { view: 'active' }, 'default'],
    ['view=archived alone', { view: 'archived' }, 'archived'],
    ['view=archived with a status', { view: 'archived', status: 'completed' }, 'filtered'],
    ['view=archived with a Project', { view: 'archived', projectId: ID }, 'filtered'],
    ['view=archived with a priority', { view: 'archived', priority: '2' }, 'filtered'],
    ['view=all alone', { view: 'all' }, 'filtered'],
    ['a status alone', { view: 'active', status: 'completed' }, 'filtered'],
    ['a Project alone', { view: 'active', projectId: ID }, 'filtered'],
    ['a priority alone', { view: 'active', priority: '3' }, 'filtered'],
  ])('is %s → %s (AC-5)', (_name, filters, kind) => {
    expect(goalListEmptyKind(filters)).toBe(kind);
  });
});
