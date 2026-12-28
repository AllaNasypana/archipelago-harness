import type { ReactNode, RefObject } from 'react';
import type { z } from 'zod';
// From the server entry: `server.ts` reaches this file through the body parser.
import type { Locale } from '@/features/i18n/server';
import type { PagedList, PagedListPage } from '@/types/paged-list';
import type { ANSWER_FIELDS } from './constants';
import type { finalizeWeekBodySchema } from './schemas/finalize-week-body-schema';
import type { saveAnswersBodySchema } from './schemas/save-answers-body-schema';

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

export type WeekAnswers = z.infer<typeof saveAnswersBodySchema>;
export type AnswerField = (typeof ANSWER_FIELDS)[number];
export type ReadAnswersOutcome =
  { kind: 'answers'; answers: WeekAnswers } | { kind: 'session_ended' } | { kind: 'failed' };
export type PutAnswersOutcome =
  | { kind: 'saved'; version: number }
  | { kind: 'stale' }
  | { kind: 'finalized' }
  | { kind: 'session_ended' }
  | { kind: 'failed' };
/** A refused save carries the answers read after it, or `null` when that read failed. */
export type SaveAnswersOutcome =
  Exclude<PutAnswersOutcome, { kind: 'stale' }> | { kind: 'stale'; current: WeekAnswers | null };
export type AutosaveStatus =
  'untouched' | 'waiting' | 'saving' | 'saved' | 'failed' | 'conflict' | 'locked';
export type AutosaveSnapshot = {
  answers: WeekAnswers | null;
  status: AutosaveStatus;
  isRetrying: boolean;
};
export type AnswersAutosave = {
  subscribe(listener: () => void): () => void;
  getSnapshot(): AutosaveSnapshot;
  receive(answers: WeekAnswers): void;
  change(field: AnswerField, text: string): void;
  flush(): void;
  retry(): void;
  takeLatest(read: WeekAnswers | null): boolean;
  markFinalized(): void;
  enter(): void;
  leave(): void;
};
export type UseAnswersAutosave = AutosaveSnapshot & {
  change: (field: AnswerField, text: string) => void;
  flush: () => void;
  retry: () => void;
  takeLatest: AnswersAutosave['takeLatest'];
};
export type FinalizeReview = Pick<PastWeek, 'weekStart' | 'weekEnd' | 'status'> & {
  reviewVersion: string;
};
export type FinalizeWeekBody = z.infer<typeof finalizeWeekBodySchema>;
export type FinalizeWeekOutcome = { kind: 'finalized' | 'session_ended' | 'failed' };
export type FinalizeRowState = 'none' | 'loading' | 'saving' | 'failed' | 'conflict' | 'ready';
/** What Finalize Week asks of the answers of the opening. */
export type FinalizableAnswers = {
  /** The server has finalized the week. */
  isConfirmed: boolean;
  /** `null` while no answers are held. */
  answersVersion: number | null;
  saveState: AutosaveStatus;
  /** Keeps what the section shows, whatever is read, until `release`. */
  hold: () => void;
  /** The week counts as finalized, and its answers as not read until the next read. */
  confirm: () => void;
  release: () => void;
  readAgain: () => Promise<ReadAnswersOutcome | undefined>;
};
export type FinalizeDialogState = {
  step: 'open' | 'finalizing' | 'error';
  /** Taken at the press, as the dates of the week are. */
  confirmation: FinalizeWeekBody;
  weekStart: string;
  weekEnd: string;
};
export type UseFinalizeWeek = {
  rowState: FinalizeRowState;
  dialog: FinalizeDialogState | null;
  open: () => void;
  cancel: () => void;
  confirm: () => void;
  onCloseFocus: (event: Event) => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
};
export type UseYourReflection = {
  /** Once a status of the week is known. */
  isShown: boolean;
  /** A finalized week with nothing unsaved: the answers are text. */
  isText: boolean;
  finalization: FinalizableAnswers;
  status: AutosaveStatus;
  isRetrying: boolean;
  answers: Record<AnswerField, string> | null;
  /** Set while the answers to show have not been read and a read has failed or is due. */
  loadError: { onRetry: () => void; isPending: boolean } | null;
  change: (field: AnswerField, text: string) => void;
  flush: () => void;
  retry: () => void;
  /** Reads the answers anew for a conflict; `failed` asks for the toast. */
  loadLatest: () => Promise<'failed' | 'done'>;
  headingRef: RefObject<HTMLHeadingElement | null>;
};
export type UseLoadLatest = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  isLoading: boolean;
  load: () => void;
};
