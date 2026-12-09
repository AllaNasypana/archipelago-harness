import type { ContributionPage, ContributionRow } from '@/lib/api/list-contributions';
import type { PagedList } from '@/types/paged-list';

export type ContributionListItem = ContributionRow;
export type ContributionListPage = ContributionPage;
export type ContributionListPageOutcome =
  { kind: 'page'; page: ContributionListPage } | { kind: 'session_ended' } | { kind: 'failed' };
export type UseContributionList = Omit<PagedList<ContributionListItem>, 'items'> & {
  contributions: ContributionListItem[];
};

/** A Goal that can receive a Contribution, as the Select offers it ("Goal — Project"). */
export type GoalOption = { id: string; label: string };
/** What the Add Contribution dialog needs from the server: the api's today and the Goal choices. */
export type ContributionFormData = { today: string; goals: GoalOption[] };

/** The raw texts the form holds. */
export type ContributionFormInput = {
  goalId: string;
  date: string;
  hours: string;
  minutes: string;
  note: string;
};
/** What a valid submit yields: the Duration in minutes, a blank Note as `null`. */
export type CreateContributionValues = {
  goalId: string;
  date: string;
  durationMinutes: number;
  note: string | null;
};
/** The BFF request body: the values plus the `requestId` of one opening. */
export type CreateContributionBody = CreateContributionValues & { requestId: string };

export type CreateContributionField = 'goalId' | 'date' | 'durationMinutes' | 'note';
export type CreateContributionFieldErrors = Partial<Record<CreateContributionField, string[]>>;
export type CreateContributionOutcome =
  | { kind: 'created' }
  | { kind: 'field_errors'; fieldErrors: CreateContributionFieldErrors }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

/** Hours and Minutes read as one Duration: its minutes, or the code of the range they break. */
export type DurationResult =
  { ok: true; minutes: number } | { ok: false; code: 'duration_range' | 'minutes_range' };
