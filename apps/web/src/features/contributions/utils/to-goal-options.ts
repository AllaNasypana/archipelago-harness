import { formatMessage } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import type { GoalOption } from '../types';

/**
 * The Goals that can receive a Contribution as Select options; a Goal of an archived Project
 * cannot (BR-014). A Goal whose exact name another offered Goal has is labelled with its Project
 * through `template`, any other Goal by its name (O2).
 */
export function toGoalOptions(goals: Goal[], template: string): GoalOption[] {
  const offered = goals.filter(({ project }) => !project.archived);
  const nameCounts = new Map<string, number>();
  for (const { name } of offered) nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  return offered.map(({ id, name, project }) => ({
    id,
    projectId: project.id,
    label:
      (nameCounts.get(name) ?? 0) > 1
        ? formatMessage(template, { goal: name, project: project.name })
        : name,
  }));
}
