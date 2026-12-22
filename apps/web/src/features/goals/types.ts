import type { RefObject } from 'react';
import type { z } from 'zod';
import type { AffectedWeek } from '@/lib/api/affected-weeks';
import type { Goal } from '@/lib/api/get-goal';
import type { ImpactReadOutcome, ImpactReadState } from '@/types/impact-read';
import type { LoadMoreState } from '@/types/load-more';
import type { PagedListPage } from '@/types/paged-list';
import type { CreatedGoal } from '@/types/goal';
import type { ProjectOption } from '@/types/project';
import type { CREATE_GOAL_FIELDS, UPDATE_GOAL_FIELDS, UPDATE_PROGRESS_FIELDS } from './constants';
import type { createGoalSchema } from './schemas/create-goal-schema';
import type { updateGoalSchema } from './schemas/update-goal-schema';

/** Which archive Banner a Goal shows (README → Archived parent). */
export type BannerKind =
  'archived' | 'project-archived' | 'both-archived' | 'archived-with-project';

export type CreateGoalField = (typeof CREATE_GOAL_FIELDS)[number];

/** What the form holds (no Priority or Project yet) and what a valid submit yields (normalized, `null` for blank). */
export type CreateGoalFormInput = z.input<typeof createGoalSchema>;
export type CreateGoalValues = z.output<typeof createGoalSchema>;

export type CreateGoalFieldErrors = Partial<Record<CreateGoalField, string[]>>;

export type CreateGoalOutcome =
  | { kind: 'created'; goal: CreatedGoal }
  | { kind: 'field_errors'; fieldErrors: CreateGoalFieldErrors }
  | { kind: 'project_archived' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

/** Where Create Goal was opened from and where its back link and Cancel return to. */
export type CreateGoalOrigin =
  | { kind: 'goals'; href: string }
  | { kind: 'unavailable'; href: string }
  | { kind: 'project'; href: string; project: ProjectOption };

/** The archive view of the Goals List (README → EPIC-03 "Filters"). */
export type GoalView = 'active' | 'archived' | 'all';

/** The normalized URL state of the Goals List; an absent filter is `undefined`, never `""`. */
export type GoalListFilters = {
  view: GoalView;
  status?: 'active' | 'completed';
  projectId?: string;
  priority?: '1' | '2' | '3';
};

export type ViewPill = { value: GoalView; href: string; selected: boolean };

export type { ProjectFilterOption } from '@/types/project';

export type GoalFilterControl = 'view' | 'status' | 'projectId' | 'priority';

export type UpdateGoalField = (typeof UPDATE_GOAL_FIELDS)[number];
export type UpdateGoalFormInput = z.input<typeof updateGoalSchema>;
export type UpdateGoalValues = z.output<typeof updateGoalSchema>;
export type UpdateGoalFieldErrors = Partial<Record<UpdateGoalField, string[]>>;

export type UpdateGoalOutcome =
  | { kind: 'updated' }
  | { kind: 'field_errors'; fieldErrors: UpdateGoalFieldErrors }
  | { kind: 'stale' }
  | { kind: 'archived'; cause: 'goal' | 'project' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

/** Where Save, Cancel and the back link of the Edit Goal page lead (D-03-26). */
export type EditGoalReturnTarget = { href: string; toList: boolean };

export type GoalTransition = 'archive' | 'restore' | 'complete' | 'reopen';
export type GoalTransitionOutcome =
  | { kind: 'done' }
  | { kind: 'project_archived' }
  | { kind: 'goal_changed' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };
/** What Goal Details offers: `hasRestore` is false for a Goal archived with its Project. */
export type UseGoalStateArgs = {
  id: string;
  archived: boolean;
  hasRestore: boolean;
  canComplete: boolean;
  canReopen: boolean;
};
/** What the re-read that follows a call has to judge. */
export type PendingGoalCall = {
  action: GoalTransition;
  outcome: 'done' | 'project_archived' | 'goal_changed' | 'unexpected';
};

/** What a row of the Goals List and `isGoalEditable` read (STUB: US-03-16-web). */
export type GoalListItem = Pick<
  Goal,
  'id' | 'name' | 'priority' | 'status' | 'archived' | 'progress'
> & { project: Pick<Goal['project'], 'name' | 'archived'> };

export type GoalListPage = { items: GoalListItem[]; nextCursor: string | null };

export type GoalListPageOutcome =
  { kind: 'page'; page: GoalListPage } | { kind: 'session_ended' } | { kind: 'failed' };

export type UseGoalList = {
  view: 'loading' | 'error' | 'rows' | 'none';
  goals: GoalListItem[];
  filters: GoalListFilters;
  isDimmed: boolean;
  loadMore: { state: LoadMoreState; onActivate: () => void } | null;
  retry: { onRetry: () => void; isPending: boolean };
  rootRef: RefObject<HTMLDivElement | null>;
};

export type ProgressEvent = {
  id: string;
  previousProgress: number;
  newProgress: number;
  note: string | null;
  occurredAt: string;
  timeZone: string;
  finalized: boolean;
};

export type ProgressEventPage = PagedListPage<ProgressEvent> & { totalCount: number };

export type ProgressEventPageOutcome =
  { kind: 'page'; page: ProgressEventPage } | { kind: 'session_ended' } | { kind: 'failed' };

export type UseGoalProgressHistory = {
  view: 'loading' | 'error' | 'rows' | 'none';
  events: ProgressEvent[];
  loadMore: { state: LoadMoreState; onActivate: () => void } | null;
  retry: { onRetry: () => void; isPending: boolean };
  rootRef: RefObject<HTMLDivElement | null>;
  countText: string | null;
};

export type UpdateGoalProgressBody = {
  progress: number;
  note: string | null;
  version: number;
};
export type UpdateProgressField = (typeof UPDATE_PROGRESS_FIELDS)[number];
export type UpdateProgressFieldErrors = Partial<Record<UpdateProgressField, string[]>>;
export type UpdateGoalProgressOutcome =
  | { kind: 'updated' }
  | { kind: 'field_errors'; fieldErrors: UpdateProgressFieldErrors }
  | { kind: 'stale' }
  | { kind: 'locked' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };
/** What the Update Progress dialog reads from the Goal when it opens. */
export type UpdateProgressGoal = Pick<Goal, 'id' | 'name' | 'progress' | 'version'> & {
  projectName: string;
  /** Server-computed: false once the Goal is completed or archived, or its Project is. */
  canUpdate: boolean;
};
/** Whether the Update Progress dialog takes a save, shows a stale value, or is closed to saving. */
export type ProgressDialogStatus = 'open' | 'stale' | 'locked';
/** Why the page is read again: after a stale answer, on Reload, or only to settle a failure. */
export type ReReadKind = 'answer' | 'reload' | 'settle';
export type UpdateProgressFormInput = { progress: string; note: string };
/** Which Goal action a confirmation reads the affected Weeks for. */
export type GoalImpactKind = 'archive' | 'completion';
/** The Weeks whose plans will need a review, and whether a completed Goal stays in this week. */
export type GoalImpact = { weeks: AffectedWeek[]; staysInCurrentWeek: boolean };
export type GoalImpactOutcome = ImpactReadOutcome<GoalImpact>;
export type UseGoalImpactArgs = { goalId: string; kind: GoalImpactKind; isOpen: boolean };
export type UseGoalImpact = {
  state: ImpactReadState;
  lines: string[];
  isRetrying: boolean;
  retry: () => void;
  retryRef: RefObject<HTMLButtonElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
};
