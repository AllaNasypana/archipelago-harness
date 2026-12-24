import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import type { DashboardPeriod, DashboardWeek } from '@/lib/api/get-dashboard';
import type { ProjectOption } from '@/types/project';

export type { DashboardPeriod };
export type DashboardGateProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export type PeriodPill = { value: DashboardPeriod; href: string; selected: boolean };
/** A visit of the page: one history entry with one period. */
export type DashboardEntry = { bfcacheId: string; period: DashboardPeriod };
/** One answer of the body's read as this tab is told of it; `week: null` is a failed read. */
export type DashboardRead = {
  id: string;
  week: { weekStart: string; snapshot: string } | null;
};
/** The server-rendered parts of the page that follow one plan version. */
export type DashboardVersionView = {
  number: number;
  summary: ReactNode;
  comparison: ReactNode;
  focusGoals: ReactNode;
  insights: ReactNode;
};
/** The step a Current Week without a plan offers, decided by what the Workspace has. */
export type NextStep =
  | { kind: 'plan' | 'first_project' | 'goals' | 'projects' }
  | { kind: 'first_goal'; projects: ProjectOption[] };
/** The next step as the page draws it. */
export type NextStepView = {
  icon: LucideIcon;
  title: string;
  text: string;
  link: { href: string; label: string; isCreate: boolean };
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
