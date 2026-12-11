import type { Goal } from '@/lib/api/get-goal';
import { toGoalOptions } from './to-goal-options';

const TEMPLATE = '{goal} — {project}';
const goal = (n: number, project: { name: string; archived: boolean }): Goal => ({
  id: `g-${n}`,
  name: `Goal ${n}`,
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: null,
  version: 1,
  project: { id: `p-${n}`, ...project },
});

describe('toGoalOptions (AC-1, AC-3, O2)', () => {
  it('labels a Goal whose name no other offered Goal has by the name, in the api order (AC-1, ADR-018)', () => {
    const goals = [
      goal(2, { name: 'Career', archived: false }),
      goal(1, { name: 'Health Plan', archived: false }),
    ];

    expect(toGoalOptions(goals, TEMPLATE)).toEqual([
      { id: 'g-2', label: 'Goal 2', projectId: 'p-2' },
      { id: 'g-1', label: 'Goal 1', projectId: 'p-1' },
    ]);
  });

  it('labels each of two same-named Goals "{goal} — {project}" (AC-1, O2, BR-008)', () => {
    const goals = [
      { ...goal(1, { name: 'Health Plan', archived: false }), name: 'Run' },
      goal(2, { name: 'Career', archived: false }),
      { ...goal(3, { name: 'Work', archived: false }), name: 'Run' },
    ];

    expect(toGoalOptions(goals, TEMPLATE)).toEqual([
      { id: 'g-1', label: 'Run — Health Plan', projectId: 'p-1' },
      { id: 'g-2', label: 'Goal 2', projectId: 'p-2' },
      { id: 'g-3', label: 'Run — Work', projectId: 'p-3' },
    ]);
  });

  it('uses the template it is given, so each locale words its own label (AC-1, O2)', () => {
    const goals = [
      { ...goal(1, { name: 'Здоров’я', archived: false }), name: 'Біг' },
      { ...goal(2, { name: 'Робота', archived: false }), name: 'Біг' },
    ];

    expect(toGoalOptions(goals, '{goal} / {project}').map(({ label }) => label)).toEqual([
      'Біг / Здоров’я',
      'Біг / Робота',
    ]);
  });

  it('adds no suffix when the same-named Goal belongs to an archived Project (AC-1, O2, BR-014)', () => {
    const goals = [
      { ...goal(1, { name: 'Old', archived: true }), name: 'Run' },
      { ...goal(2, { name: 'Career', archived: false }), name: 'Run' },
    ];

    expect(toGoalOptions(goals, TEMPLATE)).toEqual([{ id: 'g-2', label: 'Run', projectId: 'p-2' }]);
  });

  it('compares names exactly: names differing only in case get no suffix (AC-1, O2, ADR-015)', () => {
    const goals = [
      { ...goal(1, { name: 'Health Plan', archived: false }), name: 'Run' },
      { ...goal(2, { name: 'Career', archived: false }), name: 'run' },
    ];

    expect(toGoalOptions(goals, TEMPLATE).map(({ label }) => label)).toEqual(['Run', 'run']);
  });

  it('drops a Goal of an archived Project (AC-1, BR-014)', () => {
    const goals = [
      goal(1, { name: 'Old', archived: true }),
      goal(2, { name: 'Career', archived: false }),
    ];

    expect(toGoalOptions(goals, TEMPLATE)).toEqual([
      { id: 'g-2', label: 'Goal 2', projectId: 'p-2' },
    ]);
  });

  it('carries the id of the Project of each Goal, two Goals of one Project sharing it (AC-1, AC-3)', () => {
    const shared = { id: 'p-9', name: 'Shared', archived: false };
    const goals = [
      { ...goal(1, shared), project: shared },
      { ...goal(2, shared), project: shared },
    ];

    expect(toGoalOptions(goals, TEMPLATE).map(({ projectId }) => projectId)).toEqual([
      'p-9',
      'p-9',
    ]);
  });

  it('returns an empty list for no Goals (AC-1)', () => {
    expect(toGoalOptions([], TEMPLATE)).toEqual([]);
  });
});
