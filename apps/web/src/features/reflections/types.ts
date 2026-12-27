import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import type { PagedList, PagedListPage } from '@/types/paged-list';

export type PastWeek = {
  weekStart: string;
  weekEnd: string;
  timeZone: string;
  status: 'pending' | 'finalized';
  finalizedAt: string | null;
};

export type PastWeekPage = PagedListPage<PastWeek> & { firstWeekEnd: string };

export type PastWeekPageOutcome =
  { kind: 'page'; page: PastWeekPage } | { kind: 'session_ended' } | { kind: 'failed' };

export type UsePastWeeks = Pick<PagedList<PastWeek>, 'view' | 'loadMore' | 'retry' | 'rootRef'> & {
  weeks: PastWeek[];
  firstWeekEnd: string | null;
};

export type ReflectionViewProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
/** The server-rendered parts of the week page that follow one plan version. */
export type WeekVersionView = { number: number; summary: ReactNode; comparison: ReactNode };
/** One day of the chart, every text formatted; `minutes` is by series index. */
export type WeekChartDay = {
  date: string;
  weekday: string;
  title: string;
  name: string;
  total: string;
  minutes: number[];
  rows: { series: number; label: string; time: string }[];
};
export type WeekChartTick = { minutes: number; label: string };
export type AttentionWeekday = { date: string; weekday: string; title: string };
export type AttentionSeries = { key: string; label: string; minutes: number[] };
export type FilteredSeries = AttentionSeries & { isShown: boolean };
export type GoalTable = {
  columns: AttentionWeekday[];
  rows: {
    key: string;
    position: number;
    label: string;
    cells: { step: number; text: string; name: string }[];
  }[];
  smallest: string;
  largest: string;
};
/**
 * `series` holds the labels; the index of a series is its colour. A switched-off series keeps its
 * index and has zero minutes.
 */
export type WeekChartView = {
  series: string[];
  days: WeekChartDay[];
  ticks: WeekChartTick[];
  totalLabel: string;
};
