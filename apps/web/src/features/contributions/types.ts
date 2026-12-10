import type { MouseEvent } from 'react';
import type { z } from 'zod';
import type { Goal } from '@/lib/api/get-goal';
import type { ContributionTotal } from '@/lib/api/get-contribution-total';
import type { ContributionPage, ContributionRow } from '@/lib/api/list-contributions';
import type { PagedList } from '@/types/paged-list';
import type { contributionFiltersSchema } from './schemas/contribution-filters-schema';

export type ContributionListItem = ContributionRow;
export type ContributionListPage = ContributionPage;
export type ContributionListPageOutcome =
  { kind: 'page'; page: ContributionListPage } | { kind: 'session_ended' } | { kind: 'failed' };
export type UseContributionList = Omit<PagedList<ContributionListItem>, 'items'> & {
  contributions: ContributionListItem[];
  filters: ContributionFilters;
  hasFilters: boolean;
  isRangeInvalid: boolean;
};

/** A Goal that can receive a Contribution, as the Select offers it ("Goal — Project"). */
export type GoalOption = { id: string; label: string };
/** What the Add Contribution dialog needs from the server: the api's today and the Goal choices. */
export type ContributionFormData = { today: string; goals: GoalOption[] };

/** The Goal a dialog opened from Goal Details is fixed to; display data only. */
export type FixedGoal = { id: string; name: string; projectName: string };
/** What the form hook takes beyond the server read; `fixedGoal` is set on Goal Details only. */
export type ContributionFormOptions = {
  fixedGoal?: FixedGoal;
  onSaved?: (saved: SavedContribution | null) => void;
};
/** What the Add dialog of Goal Details needs from the server: the api's today and its Goal. */
export type GoalContributionFormData = { today: string; goal: FixedGoal };
/** What the heading of the Goal Details section offers: the button, the Completed line or nothing. */
export type GoalAddState = 'add' | 'completed' | 'none';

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
  | { kind: 'created'; saved: SavedContribution | null }
  | { kind: 'field_errors'; fieldErrors: CreateContributionFieldErrors }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

/** Hours and Minutes read as one Duration: its minutes, or the code of the range they break. */
export type DurationResult =
  { ok: true; minutes: number } | { ok: false; code: 'duration_range' | 'minutes_range' };

/** The URL filters of the Contributions List; an absent filter is absent, never `''`. */
export type ContributionFilters = z.infer<typeof contributionFiltersSchema>;
export type ContributionDateField = 'from' | 'to';
export type { ProjectFilterOption as FilterProject } from '@/types/project';
/** What the Goal options need of a Goal. */
export type FilterGoal = Pick<Goal, 'id' | 'name' | 'archived' | 'project'>;
/** The words an option list adds: its "All …" label and the archived suffix. */
export type FilterOptionText = { all: string; archived: string };
/** A rejected date pick, shown only while the URL search it was made on is current (C2). */
export type ContributionDateDraft = {
  search: string;
  field: ContributionDateField;
  value: string;
};

/** The total time and the number of the Contributions that match the filters. */
export type { ContributionTotal } from '@/lib/api/get-contribution-total';
export type ContributionTotalOutcome =
  { kind: 'total'; total: ContributionTotal } | { kind: 'session_ended' } | { kind: 'failed' };

/** The range the line names: the api's week, the URL dates, or one lone URL date. */
export type ContributionRange =
  | { kind: 'week' | 'between'; from: string; to: string }
  | { kind: 'upTo'; to: string }
  | { kind: 'from'; from: string };
/** What the line shows of the total: nothing, the value (dimmed while a read is in flight) or the notice. */
export type ContributionRangeTotalView = {
  range: string | null;
  isThisWeek: boolean;
  total:
    { kind: 'none' } | { kind: 'value'; text: string; isBusy: boolean } | { kind: 'unavailable' };
};

/** The entry a save reported: its date and Goal, Project and the api's week (`null` when unreadable). */
export type SavedContribution = {
  date: string;
  goalId: string;
  projectId: string;
  week: { weekStart: string; weekEnd: string } | null;
};
/** A save and the page URL it was made on. */
export type SavedContributionStamp = {
  entry: SavedContribution;
  pathname: string;
  search: string;
};
export type SavedContributionValue = {
  stamp: SavedContributionStamp | null;
  report(entry: SavedContribution | null): void;
  clear(): void;
};

/** What the line under the filters shows and does; `href` is `null` when the api gave no week. */
export type ContributionSavedLineView = {
  text: string;
  href: string | null;
  handleShowWeek: (event: MouseEvent<HTMLAnchorElement>) => void;
  handleClose: () => void;
};

/** What Goal Details shows of an entry: Date, Duration and Note. */
export type LatestContribution = Pick<ContributionRow, 'id' | 'date' | 'durationMinutes' | 'note'>;
export type LatestContributionsOutcome =
  { kind: 'items'; items: LatestContribution[] } | { kind: 'session_ended' } | { kind: 'failed' };

/** What the Contributions section of Goal Details shows; `view` picks its body. */
export type GoalContributionsState =
  | { view: 'loading' }
  | { view: 'error'; retry: { onRetry: () => void; isPending: boolean } }
  | { view: 'empty' }
  | {
      view: 'populated';
      totalText: string;
      countText: string;
      entries: LatestContribution[];
      href: string;
    };
