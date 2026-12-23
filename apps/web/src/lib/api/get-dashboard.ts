import 'server-only';
import type {
  DashboardFocusGoalResponseDto,
  DashboardResponseDto,
  DeviationInsightResponseDto,
  GetDashboardData,
  MissingActivityInsightResponseDto,
  UnderallocatedPlanInsightResponseDto,
  UnplannedAttentionInsightResponseDto,
} from '@archipelago/api-client';
import { PRIORITIES } from '@/lib/utils/form-fields';
import { isCalendarDate } from '@/lib/utils/is-calendar-date';
import { isCount, isNumber, isShare } from './body-checks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';
import { toVersion, type AttentionPlannedGoal, type VersionAttention } from './version-attention';

const DASHBOARD_PATH = '/api/v1/analytics/dashboard' satisfies GetDashboardData['url'];

export type DashboardPeriod = NonNullable<NonNullable<GetDashboardData['query']>['period']>;
/** One insight of a version; a deviation also carries its Goal's name. */
export type DashboardInsight =
  | MissingActivityInsightResponseDto
  | UnderallocatedPlanInsightResponseDto
  | UnplannedAttentionInsightResponseDto
  | (DeviationInsightResponseDto & { goalName: string });
/** A version of the week's plan against its recorded time; shares and deviations unrounded. */
export type DashboardVersion = Omit<VersionAttention, 'goals'> & {
  focus: number | null;
  focusMinutes: number;
  insights: DashboardInsight[];
  goals: (AttentionPlannedGoal &
    Pick<DashboardFocusGoalResponseDto, 'priority' | 'progress' | 'allTimeMinutes'> & {
      deviation: number | null;
    })[];
};
export type DashboardWeek = {
  period: DashboardPeriod;
  weekStart: string;
  weekEnd: string;
  /** `null` for the Current Week, a status for the Previous Week. */
  finalization: DashboardResponseDto['finalization'];
  trackedMinutes: number;
  original: DashboardVersion | null;
  current: DashboardVersion | null;
};

const priorities: readonly unknown[] = PRIORITIES;

const PAST_FINALIZATIONS: readonly unknown[] = [
  'not_finalized',
  'finalized',
  'outside_reflection',
] satisfies DashboardResponseDto['finalization'][];

/** A finalization that fits its period: none for the Current Week, a status for the Previous. */
const isFinalizationOf = (
  period: DashboardPeriod,
  value: unknown,
): value is DashboardWeek['finalization'] =>
  period === 'current' ? value === null : PAST_FINALIZATIONS.includes(value);

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && isCalendarDate(value);

/** One insight with only its kind's fields, `null` when it is not the shape the api promises. */
function toInsight(value: unknown, goals: DashboardVersion['goals']): DashboardInsight | null {
  if (!isRecord(value)) return null;
  const { kind, unallocated, unplanned, goalId, plannedAttention, actual, deviation } = value;
  switch (kind) {
    case 'missing_activity':
      return { kind };
    case 'underallocated_plan':
      return isCount(unallocated) ? { kind, unallocated } : null;
    case 'unplanned_attention':
      return isNumber(unplanned) ? { kind, unplanned } : null;
    case 'deviation': {
      const goal = goals.find((row) => row.goalId === goalId);
      return goal && Number.isInteger(plannedAttention) && isNumber(actual) && isNumber(deviation)
        ? {
            kind,
            goalId: goal.goalId,
            goalName: goal.name,
            plannedAttention: plannedAttention as number,
            actual,
            deviation,
          }
        : null;
    }
    default:
      return null;
  }
}

function toDashboardVersion(value: unknown, hasTime: boolean): DashboardVersion | null {
  const version = toVersion(value, hasTime);
  if (!version || !isRecord(value)) return null;
  const { focus, focusMinutes } = value;
  // `toVersion` accepted `goals` as an array of records, row for row the same as its own.
  const rows = value.goals as Record<string, unknown>[];
  const goals = version.goals.map((goal, index) => {
    const { deviation, priority, progress, allTimeMinutes } = rows[index] ?? {};
    return isShare(deviation, hasTime) &&
      priorities.includes(priority) &&
      isCount(progress) &&
      progress <= 100 &&
      isCount(allTimeMinutes)
      ? { ...goal, deviation, priority, progress, allTimeMinutes }
      : null;
  });
  if (!isShare(focus, hasTime) || !isCount(focusMinutes) || goals.includes(null)) return null;
  const accepted = goals as DashboardVersion['goals'];
  if (!Array.isArray(value.insights)) return null;
  const insights = value.insights.map((insight) => toInsight(insight, accepted));
  if (insights.includes(null)) return null;
  return {
    ...version,
    focus,
    focusMinutes,
    insights: insights as DashboardInsight[],
    goals: accepted,
  };
}

function toDashboardWeek(body: unknown, asked: DashboardPeriod): DashboardWeek | null {
  if (!isRecord(body)) return null;
  const { period, weekStart, weekEnd, finalization, trackedMinutes } = body;
  if (period !== asked || !isDate(weekStart) || !isDate(weekEnd) || !isCount(trackedMinutes)) {
    return null;
  }
  if (!isFinalizationOf(asked, finalization)) return null;
  const week = { period: asked, weekStart, weekEnd, finalization, trackedMinutes };
  if (body.original === null && body.current === null) {
    return { ...week, original: null, current: null };
  }
  const hasTime = trackedMinutes > 0;
  const original = toDashboardVersion(body.original, hasTime);
  const current = toDashboardVersion(body.current, hasTime);
  return original && current ? { ...week, original, current } : null;
}

/**
 * The Dashboard week of a period, only the fields the page shows. Never throws, never retries,
 * never logs (AGENTS.md §7).
 */
export async function getDashboard(period: DashboardPeriod): Promise<Result<DashboardWeek>> {
  try {
    const token = await getLiveAccessToken();
    if (!token.ok) return token;

    const response = await fetch(
      `${parseApiBaseUrl(process.env)}${DASHBOARD_PATH}?period=${period}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token.data}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      },
    );
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: ['period'],
      });
    }
    const week = toDashboardWeek(await response.json(), period);
    return week ? { ok: true, data: week } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
