import type { RefObject } from 'react';
import type { z } from 'zod';
import type { Goal } from '@/lib/api/get-goal';
import type { CreatedGoal } from '@/types/goal';
import type { CREATE_GOAL_FIELDS, UPDATE_GOAL_FIELDS } from './constants';
import type { createGoalSchema } from './schemas/create-goal-schema';
import type { updateGoalSchema } from './schemas/update-goal-schema';

/** Which archive Banner a Goal shows (README → Archived parent). */
export type BannerKind = 'archived' | 'project-archived' | 'both-archived';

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

/** An Active Project the Goal can be created in. */
export type ProjectOption = { id: string; name: string };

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

/** A Project the filter can pick, archived ones included. */
export type ProjectFilterOption = { id: string; name: string; archived: boolean };

export type GoalFilterControl = 'view' | 'status' | 'projectId' | 'priority';

/** The filter control that changed the URL to `href` and keeps focus once it renders. */
export type GoalFilterFocusTarget = { control: GoalFilterControl; href: string };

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

export type GoalListLoadMoreState = 'idle' | 'pending' | 'blocked' | 'failed';

export type UseGoalList = {
  view: 'loading' | 'error' | 'rows' | 'none';
  goals: GoalListItem[];
  filters: GoalListFilters;
  isDimmed: boolean;
  loadMore: { state: GoalListLoadMoreState; onActivate: () => void } | null;
  retry: { onRetry: () => void; isPending: boolean };
  rootRef: RefObject<HTMLDivElement | null>;
};

/** Where the focus goes once the last page is in: only if it was on the control that loaded it (D-03-44). */
export type GoalListFocusPlan = {
  key: string;
  firstNewIndex: number;
  movedAway: boolean;
  stop: () => void;
};
