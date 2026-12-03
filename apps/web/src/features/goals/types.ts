import type { z } from 'zod';
import type { CreatedGoal } from '@/types/goal';
import type { CREATE_GOAL_FIELDS } from './constants';
import type { createGoalSchema } from './schemas/create-goal-schema';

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
