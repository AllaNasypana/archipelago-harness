import 'server-only';
import type { DashboardFocusGoalResponseDto, GetDashboardData } from '@archipelago/api-client';
import { PRIORITIES } from '@/lib/utils/form-fields';
import { isCalendarDate } from '@/lib/utils/is-calendar-date';
import { isCount, isShare } from './body-checks';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { isRecord } from './get-weekly-plan';
import { getLiveAccessToken } from './live-access-token';
import type { Result } from './types';
import { toVersion, type AttentionPlannedGoal, type VersionAttention } from './version-attention';

const DASHBOARD_PATH = '/api/v1/analytics/dashboard' satisfies GetDashboardData['url'];

export type DashboardPeriod = NonNullable<NonNullable<GetDashboardData['query']>['period']>;
/** A version of the week's plan against its recorded time; shares and deviations unrounded. */
export type DashboardVersion = Omit<VersionAttention, 'goals'> & {
  focus: number | null;
  focusMinutes: number;
  goals: (AttentionPlannedGoal &
    Pick<DashboardFocusGoalResponseDto, 'priority' | 'progress' | 'allTimeMinutes'> & {
      deviation: number | null;
    })[];
};
export type DashboardWeek = {
  period: DashboardPeriod;
  weekStart: string;
  weekEnd: string;
  trackedMinutes: number;
  original: DashboardVersion | null;
  current: DashboardVersion | null;
};

const priorities: readonly unknown[] = PRIORITIES;

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && isCalendarDate(value);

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
  return { ...version, focus, focusMinutes, goals: goals as DashboardVersion['goals'] };
}

function toDashboardWeek(body: unknown, asked: DashboardPeriod): DashboardWeek | null {
  if (!isRecord(body)) return null;
  const { period, weekStart, weekEnd, trackedMinutes } = body;
  if (period !== asked || !isDate(weekStart) || !isDate(weekEnd) || !isCount(trackedMinutes)) {
    return null;
  }
  const week = { period: asked, weekStart, weekEnd, trackedMinutes };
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
