import type { RefObject } from 'react';
import type { z } from 'zod';
import type { AffectedWeek } from '@/lib/api/affected-weeks';
import type { ProjectSummary } from '@/lib/api/get-project';
import type { ImpactReadState } from '@/types/impact-read';
import type { LoadMoreState } from '@/types/load-more';
import type { CreatedProject } from '@/types/project';
import type { CREATE_PROJECT_FIELDS, PROJECT_STATUS_FILTERS } from './constants';
import type { createProjectSchema } from './schemas/create-project-schema';
import type { updateProjectSchema } from './schemas/update-project-schema';

export type { Priority } from '@/types/priority';
export type ProjectStatusFilter = (typeof PROJECT_STATUS_FILTERS)[number];
/** One status filter link of the Projects list. */
export type StatusPill = { value: ProjectStatusFilter; href: string; selected: boolean };
export type CreateProjectField = (typeof CREATE_PROJECT_FIELDS)[number];

/** What the form holds (no Priority yet) and what a valid submit yields (normalized, `null` for blank). */
export type CreateProjectFormInput = z.input<typeof createProjectSchema>;
export type CreateProjectValues = z.output<typeof createProjectSchema>;

export type CreateProjectFieldErrors = Partial<Record<CreateProjectField, string[]>>;

export type CreateProjectOutcome =
  | { kind: 'created'; project: CreatedProject }
  | { kind: 'field_errors'; fieldErrors: CreateProjectFieldErrors }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

export type UpdateProjectFormInput = z.input<typeof updateProjectSchema>;
export type UpdateProjectValues = z.output<typeof updateProjectSchema>;

export type UpdateProjectOutcome =
  | { kind: 'updated' }
  | { kind: 'field_errors'; fieldErrors: CreateProjectFieldErrors }
  | { kind: 'stale' }
  | { kind: 'archived' }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

/** Where Save, Cancel and the back link of the Edit page lead (AC-3). */
export type EditReturnTarget = { href: string; toList: boolean };

/** The Goals an Archive takes along and the Weeks whose plans will need a review. */
export type ProjectArchiveImpact = { goalCount: number; weeks: AffectedWeek[] };

/** What the Archive Project dialog reads: the state of the read and its two lines. */
export type UseProjectArchiveImpact = {
  state: ImpactReadState;
  goalsLine: string | null;
  weeksLine: string | null;
  isRetrying: boolean;
  retry: () => void;
  retryRef: RefObject<HTMLButtonElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
};

export type ProjectTransition = 'archive' | 'restore';
export type ProjectTransitionOutcome =
  { kind: 'done' } | { kind: 'session_ended' } | { kind: 'unexpected' };
/** What the re-read that follows a call has to judge: `reached` is true when the call succeeded. */
export type PendingCall = { action: ProjectTransition; reached: boolean };

/** One row of the Projects List: what the table reads, with the Goals count (D-03-45). */
export type ProjectListItem = Pick<ProjectSummary, 'id' | 'name' | 'priority' | 'status'> & {
  goalCount: number;
};
export type ProjectListPage = { items: ProjectListItem[]; nextCursor: string | null };
export type ProjectListPageOutcome =
  { kind: 'page'; page: ProjectListPage } | { kind: 'session_ended' } | { kind: 'failed' };
export type UseProjectList = {
  view: 'loading' | 'error' | 'rows' | 'none';
  projects: ProjectListItem[];
  status: ProjectStatusFilter;
  isDimmed: boolean;
  loadMore: { state: LoadMoreState; onActivate: () => void } | null;
  retry: { onRetry: () => void; isPending: boolean };
  rootRef: RefObject<HTMLDivElement | null>;
};
