import { bffErrorCode } from '@/lib/utils/bff-error-code';
import { GOAL_REFUSAL_STATE, WEEK_REFUSAL_TEXT } from '../constants';
import type { ConfirmPlanBody, PlanRefusal, WeekRefusal } from '../types';
import { goalRefusalsOf } from './goal-refusals-of';

function isWeekRefusal(code: unknown): code is WeekRefusal {
  return typeof code === 'string' && Object.hasOwn(WEEK_REFUSAL_TEXT, code);
}

/** What a refused Confirm or Save is, from its status and body; shared by both requests. */
export function planRefusalOf(
  status: number,
  json: unknown,
  sent: ConfirmPlanBody,
  redirectIfEnded: (body: unknown) => boolean,
): PlanRefusal {
  if (status === 401 && redirectIfEnded(json)) return { kind: 'session_ended' };
  const code = bffErrorCode(json);
  if (status === 409 && typeof code === 'string' && Object.hasOwn(GOAL_REFUSAL_STATE, code)) {
    const goals = goalRefusalsOf(json, sent);
    if (goals) return { kind: 'goals_refused', goals };
  }
  return isWeekRefusal(code) ? { kind: 'week_refused', reason: code } : { kind: 'failed' };
}
