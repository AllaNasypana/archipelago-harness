import type { GoalRead } from '@/lib/api/get-goal';
import {
  bannerKind,
  canCompleteGoal,
  canReopenGoal,
  canUpdateGoalProgress,
  isGoalEditable,
  progressHint,
} from './goal-view-state';

const base: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 50,
  deadline: null,
  overdue: false,
  archivedWithProject: false,
  version: 1,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const make = (patch: Partial<Omit<GoalRead, 'project'>>, projectArchived = false): GoalRead => ({
  ...base,
  ...patch,
  project: { ...base.project, archived: projectArchived },
});

describe('progressHint', () => {
  it.each([
    ['active 100, nothing archived', make({ progress: 100 }), 'at-max'],
    ['active 99', make({ progress: 99 }), null],
    ['active 0', make({ progress: 0 }), null],
    ['active 100, Goal archived', make({ progress: 100, archived: true }), null],
    ['active 100, Project archived', make({ progress: 100 }, true), null],
    ['active 100, both archived', make({ progress: 100, archived: true }, true), null],
    ['completed 100', make({ status: 'completed', progress: 100 }), 'locked'],
    ['completed 40', make({ status: 'completed', progress: 40 }), 'locked'],
    ['completed, Goal archived', make({ status: 'completed', archived: true }), 'locked'],
    ['completed, Project archived', make({ status: 'completed' }, true), 'locked'],
    [
      'completed 100, both archived',
      make({ status: 'completed', progress: 100, archived: true }, true),
      'locked',
    ],
  ])('%s gives %s (AC-2)', (_name, goal, expected) => {
    expect(progressHint(goal)).toBe(expected);
  });
});

describe('bannerKind', () => {
  it.each([
    ['nothing archived', make({}), null],
    ['Goal archived', make({ archived: true }), 'archived'],
    ['Project archived', make({}, true), 'project-archived'],
    ['both archived, on its own', make({ archived: true }, true), 'both-archived'],
    [
      'both archived, together',
      make({ archived: true, archivedWithProject: true }, true),
      'archived-with-project',
    ],
    [
      'completed, both archived, together',
      make({ status: 'completed', archived: true, archivedWithProject: true }, true),
      'archived-with-project',
    ],
    ['Goal archived, flag true', make({ archived: true, archivedWithProject: true }), 'archived'],
    ['Project archived, flag true', make({ archivedWithProject: true }, true), 'project-archived'],
    ['nothing archived, flag true', make({ archivedWithProject: true }), null],
    ['completed, Goal archived', make({ status: 'completed', archived: true }), 'archived'],
    ['completed, Project archived', make({ status: 'completed' }, true), 'project-archived'],
    ['completed, nothing archived', make({ status: 'completed' }), null],
  ])('%s gives %s (AC-3)', (_name, goal, expected) => {
    expect(bannerKind(goal)).toBe(expected);
  });
});

describe('isGoalEditable', () => {
  it.each([
    ['active, nothing archived', make({}), true],
    ['completed, nothing archived', make({ status: 'completed' }), true],
    ['Goal archived', make({ archived: true }), false],
    ['Project archived', make({}, true), false],
    ['both archived', make({ archived: true }, true), false],
    ['completed, Goal archived', make({ status: 'completed', archived: true }), false],
    ['completed, Project archived', make({ status: 'completed' }, true), false],
  ])('%s gives %s (AC-1, AC-4)', (_name, goal, expected) => {
    expect(isGoalEditable(goal)).toBe(expected);
  });
});

describe('canCompleteGoal (US-03-08-web AC-1)', () => {
  it.each([
    ['active 100, nothing archived', make({ progress: 100 }), true],
    ['active 99', make({ progress: 99 }), false],
    ['active 0', make({ progress: 0 }), false],
    ['active 100, Goal archived', make({ progress: 100, archived: true }), false],
    ['active 100, Project archived', make({ progress: 100 }, true), false],
    ['active 100, both archived', make({ progress: 100, archived: true }, true), false],
    ['completed 100', make({ status: 'completed', progress: 100 }), false],
  ])('%s gives %s', (_name, goal, expected) => {
    expect(canCompleteGoal(goal)).toBe(expected);
  });
});

describe('canReopenGoal (US-03-08-web AC-4)', () => {
  it.each([
    ['completed, nothing archived', make({ status: 'completed', progress: 100 }), true],
    ['completed 40, nothing archived', make({ status: 'completed', progress: 40 }), true],
    ['active 100', make({ progress: 100 }), false],
    ['active 50', make({}), false],
    ['completed, Goal archived', make({ status: 'completed', archived: true }), false],
    ['completed, Project archived', make({ status: 'completed' }, true), false],
    ['completed, both archived', make({ status: 'completed', archived: true }, true), false],
  ])('%s gives %s', (_name, goal, expected) => {
    expect(canReopenGoal(goal)).toBe(expected);
  });
});

describe('canUpdateGoalProgress (US-05-02-web AC-1)', () => {
  it.each([
    ['an Active Goal', make({}), true],
    ['an Active Goal at 100', make({ progress: 100 }), true],
    ['an Active Goal at 0', make({ progress: 0 }), true],
    ['a Completed Goal', make({ status: 'completed', progress: 100 }), false],
    ['an archived Goal', make({ archived: true }), false],
    ['an Active Goal of an archived Project', make({}, true), false],
    ['an archived Goal of an archived Project', make({ archived: true }, true), false],
    ['a Completed Goal of an archived Project', make({ status: 'completed' }, true), false],
  ])('is %s: %s -> %s (PRG-AC-22, 23, 24)', (_name, goal, expected) => {
    expect(canUpdateGoalProgress(goal)).toBe(expected);
  });
});
