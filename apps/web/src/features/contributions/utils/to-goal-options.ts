import { formatMessage } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import type { GoalOption } from '../types';

/** The Goals that can receive a Contribution as Select options; a Goal of an archived Project cannot (BR-013). */
export function toGoalOptions(goals: Goal[], template: string): GoalOption[] {
  return goals
    .filter(({ project }) => !project.archived)
    .map(({ id, name, project }) => ({
      id,
      label: formatMessage(template, { goal: name, project: project.name }),
    }));
}
