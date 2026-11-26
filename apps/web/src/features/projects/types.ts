import type { z } from 'zod';
import type { CreatedProject } from '@/types/project';
import type { CREATE_PROJECT_FIELDS, PRIORITIES } from './constants';
import type { createProjectSchema } from './schemas/create-project-schema';

export type Priority = (typeof PRIORITIES)[number];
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
