import 'server-only';
import { redirect, RedirectType } from 'next/navigation';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getDashboard, type DashboardWeek } from '@/lib/api/get-dashboard';
import type { DashboardPeriod } from '../types';
import { dashboardHref } from './dashboard-href';

/**
 * One read for all gates of a render; `null` is the Load error. An invalid period (`null`) is
 * replaced by the bare URL with no api call (D71).
 */
export const requireDashboard = cache(
  async (
    locale: Locale,
    period: DashboardPeriod | null | undefined,
  ): Promise<DashboardWeek | null> => {
    if (period === null) redirect(dashboardHref(locale), RedirectType.replace);
    const result = await getDashboard(period ?? 'current');
    if (result.ok) return result.data;
    await redirectIfSessionEnded(locale, result.error.code);
    return null;
  },
);
