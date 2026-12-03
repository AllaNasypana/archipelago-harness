import 'server-only';
import type { ReopenGoalData } from '@archipelago/api-client';
import { callGoalTransition } from './call-goal-transition';
import type { Result } from './types';

const PATH = '/api/v1/goals/{id}/reopen' satisfies ReopenGoalData['url'];

export function reopenGoal(id: string): Promise<Result<{ id: string }>> {
  return callGoalTransition(id, PATH, ['goal_archived']);
}
