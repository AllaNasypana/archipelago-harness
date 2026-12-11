import type { FilterGoal } from '../types';
import { toGoalIdsOfProject, toGoalOptions, toProjectOptions } from './to-filter-options';

const P1 = '0f8fad5b-d9cb-469f-a165-70867728950e';
const P2 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const goal = (id: string, name: string, projectId: string, archived = false): FilterGoal => ({
  id,
  name,
  archived,
  project: { id: projectId, name: 'Project', archived: false },
});
const GOALS = [
  goal('g-1', 'Run', P1),
  goal('g-2', 'Swim', P2),
  goal('g-3', 'Bike', P1, true),
  goal('g-4', 'Read', P2),
];
const PROJECT_TEXT = { all: 'All projects', archived: '(archived)' };
const GOAL_TEXT = { all: 'All goals', archived: '(archived)' };
const labels = (options: { label: string }[]) => options.map((option) => option.label);

describe('toProjectOptions (AC-1)', () => {
  it('puts All projects first, then every Project in the given order, archived with the suffix', () => {
    const options = toProjectOptions(
      [
        { id: P2, name: 'Zeta', archived: false },
        { id: P1, name: 'Alpha', archived: true },
      ],
      PROJECT_TEXT,
    );

    expect(options).toEqual([
      { value: '', label: 'All projects' },
      { value: P2, label: 'Zeta' },
      { value: P1, label: 'Alpha (archived)' },
    ]);
  });

  it('is only All projects with no Project (the read failed)', () => {
    expect(toProjectOptions([], PROJECT_TEXT)).toEqual([{ value: '', label: 'All projects' }]);
  });
});

describe('toGoalOptions (AC-1, AC-7b)', () => {
  it('lists every Goal in the given order for no Project, archived ones with the suffix', () => {
    expect(labels(toGoalOptions(GOALS, {}, GOAL_TEXT))).toEqual([
      'All goals',
      'Run',
      'Swim',
      'Bike (archived)',
      'Read',
    ]);
    expect(toGoalOptions(GOALS, {}, GOAL_TEXT)[0]).toEqual({ value: '', label: 'All goals' });
  });

  it('lists only the Goals of the selected Project, in the given order', () => {
    const options = toGoalOptions(GOALS, { projectId: P1 }, GOAL_TEXT);

    expect(options.map((option) => option.value)).toEqual(['', 'g-1', 'g-3']);
  });

  it('adds the URL Goal of another Project, by its name, once (C3.2)', () => {
    const options = toGoalOptions(GOALS, { projectId: P1, goalId: 'g-2' }, GOAL_TEXT);

    expect(options.map((option) => option.value)).toEqual(['', 'g-1', 'g-2', 'g-3']);
    expect(labels(options)).toContain('Swim');
  });

  it('does not repeat a URL Goal that belongs to the selected Project', () => {
    const options = toGoalOptions(GOALS, { projectId: P1, goalId: 'g-1' }, GOAL_TEXT);

    expect(options.filter((option) => option.value === 'g-1')).toHaveLength(1);
  });

  it('adds nothing for a URL Goal that is not among the Goals', () => {
    const options = toGoalOptions(GOALS, { projectId: P1, goalId: 'unknown' }, GOAL_TEXT);

    expect(options.map((option) => option.value)).toEqual(['', 'g-1', 'g-3']);
  });

  it('is only All goals with no Goal (the read failed)', () => {
    expect(toGoalOptions([], {}, GOAL_TEXT)).toEqual([{ value: '', label: 'All goals' }]);
  });
});

describe('toGoalIdsOfProject (AC-7d)', () => {
  it('lists the Goal IDs of one Project, archived ones included', () => {
    expect(toGoalIdsOfProject(GOALS, P1)).toEqual(['g-1', 'g-3']);
    expect(toGoalIdsOfProject(GOALS, 'unknown')).toEqual([]);
  });
});
