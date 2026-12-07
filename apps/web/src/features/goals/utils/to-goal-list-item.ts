import type { Goal } from '@/lib/api/get-goal';
import type { GoalListItem } from '../types';

/** Only what a row and `isGoalEditable` read (pattern 07). */
export function toGoalListItem({
  id,
  name,
  priority,
  status,
  archived,
  progress,
  project,
}: Goal): GoalListItem {
  return {
    id,
    name,
    priority,
    status,
    archived,
    progress,
    project: { name: project.name, archived: project.archived },
  };
}
