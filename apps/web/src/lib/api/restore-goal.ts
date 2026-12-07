import 'server-only';
import type { RestoreGoalData } from '@archipelago/api-client';
import { callGoalTransition } from './call-goal-transition';
import type { Result } from './types';

const PATH = '/api/v1/goals/{id}/restore' satisfies RestoreGoalData['url'];

export function restoreGoal(id: string): Promise<Result<{ id: string }>> {
  return callGoalTransition(id, PATH);
}
