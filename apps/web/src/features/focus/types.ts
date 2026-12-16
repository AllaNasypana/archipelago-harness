import type { z } from 'zod';
import type { PlanningState } from '@/lib/api/get-week-planning-state';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import type { confirmPlanBodySchema } from './schemas/confirm-plan-body-schema';
import type { weeklyFocusQuerySchema } from './schemas/weekly-focus-query-schema';

export type WeeklyFocusTab = 'plan' | 'comparison' | 'history';
export type WeekBadgeKind = 'current' | 'future' | 'beyond' | 'past' | 'finalized';
export type WeekFocusMark = 'previous' | 'next' | 'range' | 'current' | 'tab';
/** The state of an inactive Goal of a plan row (AC-3). */
export type PlanGoalState = 'project-archived' | 'archived' | 'completed';

/** The api's today beside the planning state of the URL's week. */
export type WeekView = { today: string } & PlanningState;

export type WeeklyFocusQuery = z.infer<typeof weeklyFocusQuerySchema>;

export type WeekStepHrefs = {
  previous: string | null;
  next: string | null;
  current: string | null;
};

export type WeekGateProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** One row of the plan form: the Planned text stays raw until the request body is built. */
export type PlanRow = {
  goalId: string;
  name: string;
  projectName: string;
  plannedAttention: string;
};

export type ConfirmPlanOutcome =
  { kind: 'confirmed' } | { kind: 'plan_exists' } | { kind: 'session_ended' } | { kind: 'failed' };

export type ConfirmPlanBody = z.infer<typeof confirmPlanBodySchema>;

export type PlanFormProps = {
  week: string;
  eligibleGoals: EligibleGoal[];
  onConfirmed: () => void;
  onPlanExists: () => void;
  onCancel: () => void;
};
