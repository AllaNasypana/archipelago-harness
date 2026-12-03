import type { Goal } from '@/lib/api/get-goal';
import { bannerKind, progressHint } from './goal-view-state';

const base: Goal = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 50,
  deadline: null,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const make = (patch: Partial<Omit<Goal, 'project'>>, projectArchived = false): Goal => ({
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
    ['both archived', make({ archived: true }, true), 'both-archived'],
    ['completed, Goal archived', make({ status: 'completed', archived: true }), 'archived'],
    ['completed, Project archived', make({ status: 'completed' }, true), 'project-archived'],
    ['completed, nothing archived', make({ status: 'completed' }), null],
  ])('%s gives %s (AC-3)', (_name, goal, expected) => {
    expect(bannerKind(goal)).toBe(expected);
  });
});
