import type { z } from 'zod';
import type { CreatedProject } from '@/types/project';
import type { CREATE_PROJECT_FIELDS, PRIORITIES, PROJECT_STATUS_FILTERS } from './constants';
import type { createProjectSchema } from './schemas/create-project-schema';
import type { updateProjectSchema } from './schemas/update-project-schema';

export type Priority = (typeof PRIORITIES)[number];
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

export type ProjectTransition = 'archive' | 'restore';
export type ProjectTransitionOutcome =
  { kind: 'done' } | { kind: 'session_ended' } | { kind: 'unexpected' };
/** What the re-read that follows a call has to judge: `reached` is true when the call succeeded. */
export type PendingCall = { action: ProjectTransition; reached: boolean };
