import type { SelectOption } from '@/components/ui/select';
import type { ContributionFilters, FilterGoal, FilterOptionText, FilterProject } from '../types';

const toLabel = (name: string, archived: boolean, text: FilterOptionText) =>
  archived ? `${name} ${text.archived}` : name;

export function toProjectOptions(
  projects: FilterProject[],
  text: FilterOptionText,
): SelectOption[] {
  return [
    { value: '', label: text.all },
    ...projects.map(({ id, name, archived }) => ({
      value: id,
      label: toLabel(name, archived, text),
    })),
  ];
}

/** "All" and the Goals of the selected Project (every Goal with none); the URL Goal of another Project stays listed (C3.2). */
export function toGoalOptions(
  goals: FilterGoal[],
  { projectId, goalId }: ContributionFilters,
  text: FilterOptionText,
): SelectOption[] {
  const listed = goals.filter(
    (goal) => projectId === undefined || goal.project.id === projectId || goal.id === goalId,
  );
  return [
    { value: '', label: text.all },
    ...listed.map(({ id, name, archived }) => ({
      value: id,
      label: toLabel(name, archived, text),
    })),
  ];
}

export function toGoalIdsOfProject(goals: FilterGoal[], projectId: string): string[] {
  return goals.filter((goal) => goal.project.id === projectId).map((goal) => goal.id);
}
