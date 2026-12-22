import type { GoalRead } from '@/lib/api/get-goal';
import { goalAddState } from './goal-add-state';

const TODAY = '2026-12-10';
const goal = (status: GoalRead['status'], archived = false, projectArchived = false): GoalRead => ({
  id: 'g-1',
  name: 'Run',
  description: null,
  priority: 'P1',
  status,
  archived,
  progress: 0,
  deadline: null,
  version: 1,
  overdue: false,
  archivedWithProject: false,
  project: { id: 'p-1', name: 'Health Plan', archived: projectArchived },
});

describe('goalAddState (US-04-12-web AC-1, AC-4)', () => {
  it.each([
    ['an Active Goal and today', goal('active'), TODAY, 'add'],
    ['an Active Goal and an unreadable today', goal('active'), null, 'none'],
    ['a Completed Goal and today', goal('completed'), TODAY, 'completed'],
    ['a Completed Goal and an unreadable today', goal('completed'), null, 'completed'],
    ['an archived Active Goal', goal('active', true), TODAY, 'none'],
    ['an Active Goal of an archived Project', goal('active', false, true), TODAY, 'none'],
    ['an archived Completed Goal', goal('completed', true), TODAY, 'none'],
    ['a Completed Goal of an archived Project', goal('completed', false, true), TODAY, 'none'],
    ['an archived Goal of an archived Project', goal('active', true, true), TODAY, 'none'],
  ] as const)('gives %s the state %s (AC-1, AC-4)', (_name, given, today, expected) => {
    expect(goalAddState(given, today)).toBe(expected);
  });
});
