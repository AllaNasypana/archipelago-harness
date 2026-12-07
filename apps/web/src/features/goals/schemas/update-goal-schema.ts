import { z } from 'zod';
import { GOAL_VERSION_MAX } from '../constants';
import { createGoalRequestSchema, createGoalSchema } from './create-goal-schema';

/** The Create fields without the Project, not a fork; `version` is a prop of the form, not a field. */
export const updateGoalSchema = createGoalSchema.omit({ projectId: true });

/** BFF body: unknown keys (`projectId`, `status`, `progress`) are stripped. */
export const updateGoalRequestSchema = createGoalRequestSchema
  .omit({ projectId: true })
  .extend({ version: z.number().int().min(1).max(GOAL_VERSION_MAX) });
