import type { Goal } from '@/lib/api/get-goal';
import { toGoalListItem } from './to-goal-list-item';

const goal = {
  id: 'g-1',
  name: 'Run',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: '2026-06-15',
  version: 3,
  project: { id: 'p-1', name: 'Health Plan', archived: true },
} satisfies Goal;

describe('toGoalListItem', () => {
  it('keeps only what a row and isGoalEditable read, nothing else (AC-1)', () => {
    expect(toGoalListItem({ ...goal, extra: 'x' } as Goal)).toEqual({
      id: 'g-1',
      name: 'Run',
      priority: 'P1',
      status: 'active',
      archived: false,
      progress: 40,
      project: { name: 'Health Plan', archived: true },
    });
  });
});
