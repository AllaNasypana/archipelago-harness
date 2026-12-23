import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import type { DashboardPeriod, DashboardWeek } from '@/lib/api/get-dashboard';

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
  insights: ReactNode;
};
/** One insight as the page draws it. */
export type InsightView = {
  icon: LucideIcon;
  tone: string;
  title: string;
  text: string;
  link: { href: string; label: string } | null;
};
/** What an insight's texts and link depend on, beside the insight itself. */
export type InsightContext = {
  locale: Locale;
  week: Pick<DashboardWeek, 'period' | 'weekStart'>;
  unplannedMinutes: number;
  canAddContribution: boolean;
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
