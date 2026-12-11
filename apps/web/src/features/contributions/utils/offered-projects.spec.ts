import type { FilterProject, GoalOption } from '../types';
import { offeredProjects } from './offered-projects';

const project = (id: string, name: string, archived = false): FilterProject => ({
  id,
  name,
  archived,
});
const goal = (id: string, projectId: string): GoalOption => ({
  id,
  label: `Goal ${id}`,
  projectId,
});

describe('offeredProjects (AC-1)', () => {
  it('keeps the order of the Projects read, not the order of the Goals (AC-1, ADR-018)', () => {
    const projects = [project('p-1', 'Career'), project('p-2', 'Health'), project('p-3', 'Home')];
    const goals = [goal('g-1', 'p-3'), goal('g-2', 'p-1'), goal('g-3', 'p-2')];

    expect(offeredProjects(projects, goals).map(({ id }) => id)).toEqual(['p-1', 'p-2', 'p-3']);
  });

  it('drops a Project none of the offered Goals belongs to, archived ones among them (AC-1)', () => {
    const projects = [
      project('p-1', 'Career'),
      project('p-2', 'Old', true),
      project('p-3', 'Unused'),
    ];

    expect(offeredProjects(projects, [goal('g-1', 'p-1')])).toEqual([
      { id: 'p-1', name: 'Career' },
    ]);
  });

  it('lists a Project once when several Goals belong to it (AC-1)', () => {
    const projects = [project('p-1', 'Health')];
    const goals = [goal('g-1', 'p-1'), goal('g-2', 'p-1')];

    expect(offeredProjects(projects, goals)).toEqual([{ id: 'p-1', name: 'Health' }]);
  });

  it('returns only id and name, never the archived flag (AC-1)', () => {
    const [first] = offeredProjects([project('p-1', 'Health')], [goal('g-1', 'p-1')]);

    expect(Object.keys(first ?? {}).sort()).toEqual(['id', 'name']);
  });

  it.each([
    ['no Goals', [project('p-1', 'Health')], []],
    ['no Projects', [], [goal('g-1', 'p-1')]],
  ])('returns an empty list for %s (AC-1)', (_name, projects, goals) => {
    expect(offeredProjects(projects, goals)).toEqual([]);
  });
});
