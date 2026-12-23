import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import type { DashboardPeriod } from '@/lib/api/get-dashboard';

export type { DashboardPeriod };
export type DashboardGateProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export type PeriodPill = { value: DashboardPeriod; href: string; selected: boolean };
/** The server-rendered parts of the page that follow one plan version. */
export type DashboardVersionView = {
  number: number;
  summary: ReactNode;
  comparison: ReactNode;
  focusGoals: ReactNode;
};
/** The figures of the Focus and Unplanned cards, or why there are none. */
export type SummaryShares =
  | { reason: 'noPlan' | 'noActual' }
  | {
      reason: null;
      focus: number;
      focusMinutes: number;
      unplanned: number;
      unplannedMinutes: number;
    };
