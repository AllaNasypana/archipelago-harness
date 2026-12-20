import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import type { PlanRow } from '../types';

/** A row for an offered Goal: nothing planned yet. */
export function emptyRowOf({ goalId, name, projectName }: EligibleGoal): PlanRow {
  return { goalId, name, projectName, plannedAttention: '', refusal: null };
}
