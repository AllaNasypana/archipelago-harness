import 'server-only';
import type { CompleteGoalData } from '@archipelago/api-client';
import { callGoalTransition } from './call-goal-transition';
import type { Result } from './types';

const PATH = '/api/v1/goals/{id}/complete' satisfies CompleteGoalData['url'];

export function completeGoal(id: string): Promise<Result<{ id: string }>> {
  return callGoalTransition(id, PATH, ['goal_archived', 'goal_progress_below_100']);
}
