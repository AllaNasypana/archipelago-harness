import type { BaseSyntheticEvent, MouseEvent, RefObject } from 'react';
import type { Control, UseFormRegister } from 'react-hook-form';
import type { z } from 'zod';
import type { Goal } from '@/lib/api/get-goal';
import type { ContributionTotal } from '@/lib/api/get-contribution-total';
import type { ContributionPage, ContributionRow } from '@/lib/api/list-contributions';
import type { PagedList } from '@/types/paged-list';
import type { ProjectOption } from '@/types/project';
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

/**
 * A Goal that can receive a Contribution, as the Select offers it (labelled by the Goal name, with
 * its Project when another Goal has that name).
 */
export type GoalOption = { id: string; label: string; projectId: string };
/**
 * What the Add Contribution dialog needs from the server: the api's today, the Goal and Project
 * choices.
 */
export type ContributionFormData = {
  today: string;
  goals: GoalOption[];
  projects: ProjectOption[];
};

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

/** What Edit needs of a list row. */
export type EditableContribution = Pick<
  ContributionListItem,
  'id' | 'version' | 'date' | 'durationMinutes' | 'note' | 'goal' | 'project'
>;
/**
 * What the form markup reads of a form hook: Add holds the Goal choice; Add and Edit both supply
 * `dayTotalWarning` (`null` hides it; Edit gives `null` while locked).
 */
export type ContributionFormState = {
  register: UseFormRegister<ContributionFormInput>;
  control: Control<ContributionFormInput, unknown, CreateContributionValues>;
  goals?: GoalOption[];
  goalId?: string;
  /** Add only, not from Goal Details: the Projects that narrow the Goals. */
  projects?: ProjectOption[];
  projectId?: string;
  handleProjectChange?: (value: string) => void;
  today: string;
  fixedGoal?: FixedGoal;
  fixedGoalRef: RefObject<HTMLDivElement | null>;
  handleGoalChange?: (value: string, onChange: (value: string) => void) => void;
  handleDateChange: (value: string, onChange: (value: string) => void) => void;
  fieldErrors: { goalId?: string; date?: string; duration?: string; note?: string };
  noteLength: number;
  isNoteOverLimit: boolean;
  dayTotalWarning?: string | null;
  /** Edit only: the sentence when the chosen Date leaves the entry's week; `undefined` in Add. */
  crossWeekLine?: string | null;
  /** Edit only: the "changed somewhere else" banner. */
  isStale?: boolean;
  /** Edit only: the entry can no longer change; Date, Duration and Note are disabled. */
  isLocked?: boolean;
  /** Edit only: why it locked; the Completed text names Reopen. */
  lockReason?: LockReason | null;
  /** Edit only: takes the focus when the dialog locks. */
  closeRef?: RefObject<HTMLButtonElement | null>;
  hasSaveFailed: boolean;
  isBusy: boolean;
  submitRef: RefObject<HTMLButtonElement | null>;
  onSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  handleCancel: () => Promise<void>;
  handleDismiss: () => void;
};
/** The BFF PATCH body: the values plus the `version` the row was read at. */
export type UpdateContributionBody = {
  date: string;
  durationMinutes: number;
  note: string | null;
  version: number;
};
export type UpdateContributionField = 'date' | 'durationMinutes' | 'note';
export type UpdateContributionFieldErrors = Partial<Record<UpdateContributionField, string[]>>;
export type UpdateContributionOutcome =
  | { kind: 'updated' }
  | { kind: 'field_errors'; fieldErrors: UpdateContributionFieldErrors }
  | { kind: 'week_finalized'; fieldErrors: UpdateContributionFieldErrors }
  | { kind: 'stale' }
  | { kind: 'not_editable' }
  | { kind: 'goal_completed' }
  | { kind: 'deleted' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };
/** The api's week of a date, or nothing: a failed read shows no cross-week line. */
export type WeekOfOutcome =
  { kind: 'week'; week: { weekStart: string; weekEnd: string } } | { kind: 'failed' };
/** What the list the page shows says of the row a save was made on. */
export type ReloadedRow =
  | { kind: 'gone' }
  | { kind: 'unchanged' }
  | { kind: 'left' }
  | { kind: 'locked'; row: ContributionListItem }
  | { kind: 'fresh'; row: EditableContribution };
/** The Edit action the list rows call; `open` is `null` while the api's today is unreadable. */
export type EditContributionValue = {
  open: ((row: EditableContribution, event: MouseEvent<HTMLElement>) => void) | null;
};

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

/** The Goal and the date a Goal Details section reads its newest entries by. */
export type DeleteRowSource = { goalId: string; to: string };
export type LatestContributionsOutcome =
  { kind: 'items'; items: ContributionListItem[] } | { kind: 'session_ended' } | { kind: 'failed' };

/** What the Contributions section of Goal Details shows; `view` picks its body. */
export type GoalContributionsState =
  | { view: 'loading' }
  | { view: 'error'; retry: { onRetry: () => void; isPending: boolean } }
  | { view: 'empty' }
  | {
      view: 'populated';
      totalText: string;
      countText: string;
      entries: ContributionListItem[];
      href: string;
    };

/** Edit stands on a Goal Details section: its row source and the exit for a row that left it. */
export type EditSection = { latest: DeleteRowSource; onLeft: () => void };
/** What `useEditContributionReload` takes. */
export type EditContributionReloadOptions = {
  row: EditableContribution;
  section?: EditSection;
  /** Shows a fresh row in the form without remounting it. */
  reset: (row: EditableContribution) => void;
  onDeleted: () => void;
  /** The re-read found the same `version`: nothing new to show. */
  onUnchanged: () => void;
};
/** What `useEditContributionReload` returns. */
export type EditContributionReload = {
  current: EditableContribution;
  isLocked: boolean;
  lockReason: LockReason | null;
  isStale: boolean;
  isRereading: boolean;
  onSubmitStart: () => void;
  lock: (reason: LockReason) => void;
  handleStale: () => Promise<void>;
  handleWeekFinalized: () => 'locked' | 'under_date';
};

/** What the browser request of a Delete reports; failures are values, never rejections. */
export type DeleteContributionOutcome =
  | { kind: 'deleted' }
  | { kind: 'not_deletable' }
  | { kind: 'goal_completed' }
  | { kind: 'stale' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };
/** Why a dialog locked: its Goal was completed (the text names Reopen), or any other reason. */
export type LockReason = 'goal_completed' | 'other';
/** The one banner a Delete dialog shows, or none. */
export type DeleteNotice = 'failed' | 'locked' | 'stale' | null;
/** The Delete action the list rows call. */
export type DeleteContributionValue = {
  open: (row: EditableContribution, event: MouseEvent<HTMLElement>) => void;
};

/** Which archived Goal or Project a Restore button restores. */
export type RestoreTarget = 'goal' | 'project';
export type RestoreOutcome = {
  kind: 'restored' | 'project_archived' | 'session_ended' | 'unexpected';
};
/** Why a row is read-only; finalized, then the archived kinds, then Completed. */
export type ContributionRestriction =
  'finalized' | 'goal-archived' | 'project-archived' | 'both-archived' | 'goal-completed' | null;
/** What Restore needs of a list row. */
export type RestoreRow = Pick<ContributionListItem, 'id' | 'goal' | 'project'>;
/** The Restore action the list rows call; `pending` is the Restore in flight. */
export type RestoreContributionValue = {
  restore: (row: RestoreRow, target: RestoreTarget, event: MouseEvent<HTMLElement>) => void;
  pending: { rowId: string; target: RestoreTarget } | null;
};
