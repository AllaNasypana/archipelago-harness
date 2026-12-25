import 'server-only';
import { isCount, isShare } from './body-checks';
import { isRecord } from './get-weekly-plan';

/** A Goal of the attention read; `actual` is the unrounded share, `null` without tracked time. */
export type AttentionGoal = {
  goalId: string;
  name: string;
  completed: boolean;
  archived: boolean;
  project: { name: string; archived: boolean };
  minutes: number;
  actual: number | null;
};
export type AttentionPlannedGoal = AttentionGoal & { plannedAttention: number };
export type VersionAttention = {
  version: number;
  unplannedMinutes: number;
  unplanned: number | null;
  goals: AttentionPlannedGoal[];
  unplannedGoals: AttentionGoal[];
};
function toGoal(value: unknown, hasTime: boolean): AttentionGoal | null {
  if (!isRecord(value) || !isRecord(value.project)) return null;
  const { goalId, name, completed, archived, minutes, actual, project } = value;
  if (
    typeof goalId !== 'string' ||
    typeof name !== 'string' ||
    typeof completed !== 'boolean' ||
    typeof archived !== 'boolean' ||
    typeof project.name !== 'string' ||
    typeof project.archived !== 'boolean' ||
    !isCount(minutes) ||
    !isShare(actual, hasTime)
  ) {
    return null;
  }
  return {
    goalId,
    name,
    completed,
    archived,
    project: { name: project.name, archived: project.archived },
    minutes,
    actual,
  };
}

function toPlannedGoal(value: unknown, hasTime: boolean): AttentionPlannedGoal | null {
  const goal = toGoal(value, hasTime);
  if (!goal || !isRecord(value) || !Number.isInteger(value.plannedAttention)) return null;
  return { ...goal, plannedAttention: value.plannedAttention as number };
}

/** One compared version of a plan, `null` when it is not the shape the api promises. */
export function toVersion(value: unknown, hasTime: boolean): VersionAttention | null {
  if (!isRecord(value) || !Array.isArray(value.goals) || !Array.isArray(value.unplannedGoals)) {
    return null;
  }
  const { version, unplannedMinutes, unplanned } = value;
  const goals = value.goals.map((goal) => toPlannedGoal(goal, hasTime));
  const unplannedGoals = value.unplannedGoals.map((goal) => toGoal(goal, hasTime));
  if (
    !Number.isInteger(version) ||
    (version as number) < 1 ||
    !isCount(unplannedMinutes) ||
    !isShare(unplanned, hasTime) ||
    goals.includes(null) ||
    unplannedGoals.includes(null)
  ) {
    return null;
  }
  return {
    version: version as number,
    unplannedMinutes,
    unplanned,
    goals: goals as AttentionPlannedGoal[],
    unplannedGoals: unplannedGoals as AttentionGoal[],
  };
}
