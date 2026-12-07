import type { ProjectSummary } from '@/lib/api/get-project';
import type { ProjectListItem } from '../types';

/** Only what a row reads, with the Goals count (pattern 07). */
export function toProjectListItem(
  { id, name, priority, status }: ProjectSummary,
  goalCount: number,
): ProjectListItem {
  return { id, name, priority, status, goalCount };
}
