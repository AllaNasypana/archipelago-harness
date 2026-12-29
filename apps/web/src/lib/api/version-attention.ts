import 'server-only';
import { isCount, isShare } from './body-checks';
import { isRecord } from './get-weekly-plan';

/** The fields every read of a reviewed Goal shows. */
export type GoalFields = {
  goalId: string;
  name: string;
  completed: boolean;
  archived: boolean;
  project: { name: string; archived: boolean };
};
/** A Goal of the attention read; `actual` is the unrounded share, `null` without tracked time. */
export type AttentionGoal = GoalFields & { minutes: number; actual: number | null };
export type AttentionPlannedGoal = AttentionGoal & { plannedAttention: number };
export type VersionAttention = {
  version: number;
  unplannedMinutes: number;
  unplanned: number | null;
  goals: AttentionPlannedGoal[];
  unplannedGoals: AttentionGoal[];
};
export type ComparedGoal = AttentionPlannedGoal & { deviation: number | null };
/** A version of a week's plan against its recorded time, as both comparisons draw it. */
export type ComparedVersion = Omit<VersionAttention, 'goals'> & {
  focus: number | null;
  focusMinutes: number;
  goals: ComparedGoal[];
};

/** Only the common fields of a Goal, `null` for another shape. */
export function toGoalFields(value: unknown): GoalFields | null {
  if (!isRecord(value) || !isRecord(value.project)) return null;
  const { goalId, name, completed, archived, project } = value;
  if (
    typeof goalId !== 'string' ||
    typeof name !== 'string' ||
    typeof completed !== 'boolean' ||
    typeof archived !== 'boolean' ||
    typeof project.name !== 'string' ||
    typeof project.archived !== 'boolean'
  ) {
    return null;
  }
  return {
    goalId,
    name,
    completed,
    archived,
    project: { name: project.name, archived: project.archived },
  };
}

function toGoal(value: unknown, hasTime: boolean): AttentionGoal | null {
  const goal = toGoalFields(value);
  if (!goal || !isRecord(value)) return null;
  const { minutes, actual } = value;
  return isCount(minutes) && isShare(actual, hasTime) ? { ...goal, minutes, actual } : null;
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

/** A version with its Focus share and a deviation per planned Goal, `null` for another shape. */
export function toComparedVersion(value: unknown, hasTime: boolean): ComparedVersion | null {
  const version = toVersion(value, hasTime);
  if (!version || !isRecord(value)) return null;
  const { focus, focusMinutes } = value;
  // `toVersion` accepted `goals` as an array of records, row for row the same as its own.
  const rows = value.goals as Record<string, unknown>[];
  const goals = version.goals.map((goal, index) => {
    const deviation = rows[index]?.deviation;
    return isShare(deviation, hasTime) ? { ...goal, deviation } : null;
  });
  if (!isShare(focus, hasTime) || !isCount(focusMinutes) || goals.includes(null)) return null;
  return { ...version, focus, focusMinutes, goals: goals as ComparedGoal[] };
}
