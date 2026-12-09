import type { Goal } from '@/lib/api/get-goal';
import { toGoalOptions } from './to-goal-options';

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
const TEMPLATE = '{goal} — {project}';

describe('toGoalOptions (AC-1)', () => {
  it('labels each Goal with its Project from the template and keeps the api order (AC-1, ADR-018)', () => {
    const goals = [
      goal(2, { name: 'Career', archived: false }),
      goal(1, { name: 'Health Plan', archived: false }),
    ];

    expect(toGoalOptions(goals, TEMPLATE)).toEqual([
      { id: 'g-2', label: 'Goal 2 — Career' },
      { id: 'g-1', label: 'Goal 1 — Health Plan' },
    ]);
  });

  it('drops a Goal of an archived Project (AC-1, BR-013)', () => {
    const goals = [
      goal(1, { name: 'Old', archived: true }),
      goal(2, { name: 'Career', archived: false }),
    ];

    expect(toGoalOptions(goals, TEMPLATE)).toEqual([{ id: 'g-2', label: 'Goal 2 — Career' }]);
  });

  it('uses the template it is given, so each locale words its own label (AC-1)', () => {
    expect(
      toGoalOptions([goal(1, { name: 'Здоров’я', archived: false })], '{goal} / {project}'),
    ).toEqual([{ id: 'g-1', label: 'Goal 1 / Здоров’я' }]);
  });

  it('returns an empty list for no Goals (AC-1)', () => {
    expect(toGoalOptions([], TEMPLATE)).toEqual([]);
  });
});
