import 'server-only';
import type { ArchiveGoalData } from '@archipelago/api-client';
import { callGoalTransition } from './call-goal-transition';
import type { Result } from './types';

const PATH = '/api/v1/goals/{id}/archive' satisfies ArchiveGoalData['url'];

export function archiveGoal(id: string): Promise<Result<{ id: string }>> {
  return callGoalTransition(id, PATH);
}
